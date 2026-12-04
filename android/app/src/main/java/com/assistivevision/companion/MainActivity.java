package com.assistivevision.companion;

import android.Manifest;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.telephony.SmsManager;
import android.telephony.SubscriptionManager;
import android.webkit.PermissionRequest;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {

    private static final int REQUEST_AV_PERMISSIONS = 1001;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(EmergencyBridgePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        configureWebViewPermissions();
        requestRequiredPermissions();
    }

    private void configureWebViewPermissions() {
        if (getBridge() == null || getBridge().getWebView() == null) {
            return;
        }

        WebView webView = getBridge().getWebView();
        webView.setWebChromeClient(
            new BridgeWebChromeClient(getBridge()) {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    boolean cameraGranted =
                        ContextCompat.checkSelfPermission(
                            MainActivity.this,
                            Manifest.permission.CAMERA
                        ) == PackageManager.PERMISSION_GRANTED;
                    boolean audioGranted =
                        ContextCompat.checkSelfPermission(
                            MainActivity.this,
                            Manifest.permission.RECORD_AUDIO
                        ) == PackageManager.PERMISSION_GRANTED;

                    boolean wantsVideo = false;
                    boolean wantsAudio = false;
                    for (String res : request.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                            wantsVideo = true;
                        } else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                            wantsAudio = true;
                        }
                    }

                    if ((!wantsVideo || cameraGranted) && (!wantsAudio || audioGranted)) {
                        runOnUiThread(() -> request.grant(request.getResources()));
                        return;
                    }

                    super.onPermissionRequest(request);
                }
            }
        );
    }

    private void requestRequiredPermissions() {
        String[] required = new String[] {
            Manifest.permission.CAMERA,
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION,
            Manifest.permission.CALL_PHONE,
            Manifest.permission.SEND_SMS,
            Manifest.permission.READ_PHONE_STATE
        };
        List<String> missing = new ArrayList<>();
        for (String permission : required) {
            if (ContextCompat.checkSelfPermission(this, permission) != PackageManager.PERMISSION_GRANTED) {
                missing.add(permission);
            }
        }
        if (!missing.isEmpty()) {
            ActivityCompat.requestPermissions(
                this,
                missing.toArray(new String[0]),
                REQUEST_AV_PERMISSIONS
            );
        }
    }

    @Override
    public void onRequestPermissionsResult(
        int requestCode,
        @NonNull String[] permissions,
        @NonNull int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);

        boolean grantedAny = false;
        for (int result : grantResults) {
            if (result == PackageManager.PERMISSION_GRANTED) {
                grantedAny = true;
                break;
            }
        }

        if (grantedAny && getBridge() != null && getBridge().getWebView() != null) {
            runOnUiThread(() ->
                getBridge()
                    .getWebView()
                    .evaluateJavascript(
                        "window.dispatchEvent(new Event('native-permissions-granted'));",
                        null
                    )
            );
        }
    }

    @CapacitorPlugin(name = "EmergencyBridge")
    public static class EmergencyBridgePlugin extends Plugin {

        private JSObject buildEmergencyStatusObject(Context ctx) {
            boolean callPhone =
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.CALL_PHONE) ==
                PackageManager.PERMISSION_GRANTED;
            boolean sendSms =
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.SEND_SMS) ==
                PackageManager.PERMISSION_GRANTED;
            boolean fineLocation =
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION) ==
                PackageManager.PERMISSION_GRANTED;
            boolean coarseLocation =
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) ==
                PackageManager.PERMISSION_GRANTED;
            boolean readPhoneState =
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_PHONE_STATE) ==
                PackageManager.PERMISSION_GRANTED;
            boolean whatsappAutoSend =
                SosWhatsappAutoSenderService.isServiceEnabled(ctx);

            JSObject ret = new JSObject();
            ret.put("callPhone", callPhone);
            ret.put("sendSms", sendSms);
            ret.put("location", fineLocation || coarseLocation);
            ret.put("readPhoneState", readPhoneState);
            ret.put("whatsappAutoSend", whatsappAutoSend);
            return ret;
        }

        @PluginMethod
        public void getPermissionStatus(PluginCall call) {
            call.resolve(buildEmergencyStatusObject(getContext()));
        }

        @PluginMethod
        public void getEmergencyStatus(PluginCall call) {
            call.resolve(buildEmergencyStatusObject(getContext()));
        }

        @PluginMethod
        public void requestSosPermissions(PluginCall call) {
            if (getActivity() instanceof MainActivity) {
                ((MainActivity) getActivity()).requestRequiredPermissions();
            }
            call.resolve(buildEmergencyStatusObject(getContext()));
        }

        @PluginMethod
        public void openAccessibilitySettings(PluginCall call) {
            Context launchCtx = getActivity() != null ? getActivity() : getContext();
            boolean opened = false;
            try {
                Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                launchCtx.startActivity(intent);
                opened = true;
            } catch (Exception ignored) {
                opened = false;
            }
            JSObject ret = new JSObject();
            ret.put("opened", opened);
            call.resolve(ret);
        }

        private String normalizeEmergencyPhone(String rawPhone) {
            if (rawPhone == null) {
                return "";
            }
            String trimmed = rawPhone.trim();
            if (trimmed.isEmpty()) {
                return "";
            }
            boolean hasPlus = trimmed.startsWith("+");
            String digitsOnly = trimmed.replaceAll("[^\\d]", "");
            if (digitsOnly.isEmpty()) {
                return "";
            }
            if (!hasPlus && digitsOnly.length() == 10) {
                return "+91" + digitsOnly;
            }
            return hasPlus ? ("+" + digitsOnly) : digitsOnly;
        }

        private SmsManager resolveDualSimSmsManager(Context ctx) {
            int defaultSubId = SubscriptionManager.INVALID_SUBSCRIPTION_ID;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                defaultSubId = SubscriptionManager.getDefaultSmsSubscriptionId();
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                SmsManager baseManager = ctx.getSystemService(SmsManager.class);
                if (
                    baseManager != null &&
                    defaultSubId != SubscriptionManager.INVALID_SUBSCRIPTION_ID
                ) {
                    return baseManager.createForSubscriptionId(defaultSubId);
                }
                if (baseManager != null) {
                    return baseManager;
                }
            }

            if (
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP_MR1 &&
                defaultSubId != SubscriptionManager.INVALID_SUBSCRIPTION_ID
            ) {
                return SmsManager.getSmsManagerForSubscriptionId(defaultSubId);
            }
            return SmsManager.getDefault();
        }

        private Uri buildWhatsappSchemeUri(String cleanPhone, String body) {
            String digitsOnly = cleanPhone.replaceAll("[^\\d]", "");
            if (!digitsOnly.isEmpty()) {
                return Uri.parse(
                    "whatsapp://send?phone=" +
                    digitsOnly +
                    "&text=" +
                    Uri.encode(body)
                );
            }
            return Uri.parse("whatsapp://send?text=" + Uri.encode(body));
        }

        private boolean launchForegroundCall(
            Context ctx,
            String cleanPhone,
            boolean callPhoneGranted
        ) {
            Context launchCtx = getActivity() != null ? getActivity() : ctx;
            if (callPhoneGranted) {
                try {
                    Intent callIntent = new Intent(
                        Intent.ACTION_CALL,
                        Uri.parse("tel:" + cleanPhone)
                    );
                    callIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    launchCtx.startActivity(callIntent);
                    return true;
                } catch (Exception ignored) {
                    return false;
                }
            }

            if (getActivity() != null) {
                ActivityCompat.requestPermissions(
                    getActivity(),
                    new String[] { Manifest.permission.CALL_PHONE },
                    REQUEST_AV_PERMISSIONS
                );
            }
            try {
                Intent dialIntent = new Intent(
                    Intent.ACTION_DIAL,
                    Uri.parse("tel:" + cleanPhone)
                );
                dialIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                launchCtx.startActivity(dialIntent);
            } catch (Exception ignored) {
                // Ignore dialer launch failures.
            }
            return false;
        }

        @PluginMethod
        public void executeEmergencySos(PluginCall call) {
            String cleanPhone = normalizeEmergencyPhone(call.getString("phone", ""));
            String message = call.getString("message", "");
            boolean autoCall = Boolean.TRUE.equals(call.getBoolean("autoCall", true));
            boolean autoSms = Boolean.TRUE.equals(call.getBoolean("autoSms", true));
            boolean autoWhatsapp = Boolean.TRUE.equals(call.getBoolean("autoWhatsapp", true));

            String smsBody = (message != null && !message.trim().isEmpty())
                ? message.trim()
                : "EMERGENCY: I need assistance.";

            Context ctx = getContext();
            boolean sendSmsGranted =
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.SEND_SMS) ==
                PackageManager.PERMISSION_GRANTED;
            boolean callPhoneGranted =
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.CALL_PHONE) ==
                PackageManager.PERMISSION_GRANTED;
            boolean whatsappAutoSendEnabled =
                SosWhatsappAutoSenderService.isServiceEnabled(ctx);

            boolean smsSent = false;
            boolean callPlaced = false;
            boolean whatsappLaunched = false;

            // Step 1 (t = 0ms): Dual-SIM silent background SMS via SmsManager + immutable PendingIntent.
            if (autoSms && sendSmsGranted && !cleanPhone.isEmpty()) {
                try {
                    SmsManager smsManager = resolveDualSimSmsManager(ctx);
                    if (smsManager != null) {
                        ArrayList<String> parts = smsManager.divideMessage(smsBody);
                        ArrayList<PendingIntent> sentIntents = new ArrayList<>(parts.size());
                        int pendingFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                            ? (PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)
                            : PendingIntent.FLAG_UPDATE_CURRENT;
                        for (int i = 0; i < parts.size(); i += 1) {
                            Intent sentIntent = new Intent(
                                "com.assistivevision.companion.SMS_SENT"
                            );
                            sentIntent.setPackage(ctx.getPackageName());
                            sentIntents.add(
                                PendingIntent.getBroadcast(
                                    ctx,
                                    i,
                                    sentIntent,
                                    pendingFlags
                                )
                            );
                        }
                        smsManager.sendMultipartTextMessage(
                            cleanPhone,
                            null,
                            parts,
                            sentIntents,
                            null
                        );
                        smsSent = true;
                    }
                } catch (Exception ignored) {
                    smsSent = false;
                }
            }

            // Step 2: If Scoped Accessibility Service is enabled & autoWhatsapp is true,
            // arm auto-sender for 15s, open whatsapp://send, click Send, and place call from service.
            if (autoWhatsapp && whatsappAutoSendEnabled && !cleanPhone.isEmpty()) {
                SosWhatsappAutoSenderService.arm(cleanPhone, autoCall);
                whatsappLaunched = launchWhatsappIntent(
                    ctx,
                    buildWhatsappSchemeUri(cleanPhone, smsBody)
                );
                if (!whatsappLaunched) {
                    SosWhatsappAutoSenderService.disarm();
                } else if (autoCall && callPhoneGranted) {
                    callPlaced = true;
                }
            }

            // Step 3: If Accessibility Service is NOT enabled (or WhatsApp failed/disabled),
            // skip WhatsApp UI interruption and place immediate foreground ACTION_CALL.
            if (!whatsappLaunched && autoCall && !cleanPhone.isEmpty()) {
                callPlaced = launchForegroundCall(ctx, cleanPhone, callPhoneGranted);
            }

            JSObject ret = new JSObject();
            ret.put("smsSent", smsSent);
            ret.put("callPlaced", callPlaced);
            ret.put("whatsappLaunched", whatsappLaunched);
            ret.put("callPermissionGranted", callPhoneGranted);
            ret.put("whatsappAutoSendEnabled", whatsappAutoSendEnabled);
            call.resolve(ret);
        }

        @PluginMethod
        public void openEmergencyWhatsapp(PluginCall call) {
            String cleanPhone = normalizeEmergencyPhone(call.getString("phone", ""));
            String message = call.getString("message", "");
            String smsBody = (message != null && !message.trim().isEmpty())
                ? message.trim()
                : "EMERGENCY: I need assistance.";

            Context ctx = getContext();
            if (SosWhatsappAutoSenderService.isServiceEnabled(ctx) && !cleanPhone.isEmpty()) {
                SosWhatsappAutoSenderService.arm(cleanPhone, false);
            }

            boolean whatsappLaunched = launchWhatsappIntent(
                ctx,
                buildWhatsappSchemeUri(cleanPhone, smsBody)
            );
            if (!whatsappLaunched) {
                SosWhatsappAutoSenderService.disarm();
            }

            JSObject ret = new JSObject();
            ret.put("whatsappLaunched", whatsappLaunched);
            call.resolve(ret);
        }

        private boolean launchWhatsappIntent(Context ctx, Uri waUri) {
            Context launchCtx = getActivity() != null ? getActivity() : ctx;
            String[] packages = new String[] { "com.whatsapp", "com.whatsapp.w4b" };
            for (String pkg : packages) {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, waUri);
                    intent.setPackage(pkg);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    launchCtx.startActivity(intent);
                    return true;
                } catch (ActivityNotFoundException ignored) {
                    // Try next WhatsApp package or fallback below.
                } catch (Exception ignored) {
                    return false;
                }
            }

            try {
                Intent fallbackIntent = new Intent(Intent.ACTION_VIEW, waUri);
                fallbackIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                launchCtx.startActivity(fallbackIntent);
                return true;
            } catch (Exception ignored) {
                return false;
            }
        }
    }
}
