package com.assistivevision.companion;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.telephony.SmsManager;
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
            Manifest.permission.SEND_SMS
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

        @PluginMethod
        public void getPermissionStatus(PluginCall call) {
            Context ctx = getContext();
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

            JSObject ret = new JSObject();
            ret.put("callPhone", callPhone);
            ret.put("sendSms", sendSms);
            ret.put("location", fineLocation || coarseLocation);
            call.resolve(ret);
        }

        @PluginMethod
        public void requestSosPermissions(PluginCall call) {
            if (getActivity() instanceof MainActivity) {
                ((MainActivity) getActivity()).requestRequiredPermissions();
            }
            getPermissionStatus(call);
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

        private SmsManager resolveSmsManager(Context ctx) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                SmsManager serviceManager = ctx.getSystemService(SmsManager.class);
                if (serviceManager != null) {
                    return serviceManager;
                }
            }
            return SmsManager.getDefault();
        }

        private Uri buildWhatsappUri(String cleanPhone, String body) {
            String digitsOnly = cleanPhone.replaceAll("[^\\d]", "");
            if (!digitsOnly.isEmpty()) {
                return Uri.parse(
                    "https://api.whatsapp.com/send?phone=" +
                    digitsOnly +
                    "&text=" +
                    Uri.encode(body)
                );
            }
            return Uri.parse(
                "https://api.whatsapp.com/send?text=" + Uri.encode(body)
            );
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

            boolean smsSent = false;
            boolean callPlaced = false;
            boolean whatsappLaunched = false;

            // Step 1: Silent Background SMS via SmsManager while still in foreground.
            if (autoSms && sendSmsGranted && !cleanPhone.isEmpty()) {
                try {
                    SmsManager smsManager = resolveSmsManager(ctx);
                    if (smsManager != null) {
                        ArrayList<String> parts = smsManager.divideMessage(smsBody);
                        smsManager.sendMultipartTextMessage(
                            cleanPhone,
                            null,
                            parts,
                            null,
                            null
                        );
                        smsSent = true;
                    }
                } catch (Exception ignored) {
                    smsSent = false;
                }
            }

            // Step 2: Direct Foreground Call immediately (no delay / no BAL restriction).
            if (autoCall && !cleanPhone.isEmpty()) {
                if (callPhoneGranted) {
                    try {
                        Intent callIntent = new Intent(
                            Intent.ACTION_CALL,
                            Uri.parse("tel:" + cleanPhone)
                        );
                        callIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        Context launchCtx = getActivity() != null ? getActivity() : ctx;
                        launchCtx.startActivity(callIntent);
                        callPlaced = true;
                    } catch (Exception ignored) {
                        callPlaced = false;
                    }
                } else {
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
                        Context launchCtx = getActivity() != null ? getActivity() : ctx;
                        launchCtx.startActivity(dialIntent);
                    } catch (Exception ignored) {
                        // Ignore dialer launch failures.
                    }
                }
            }

            // Step 3: Only auto-launch WhatsApp when autoCall is false so active calls aren't interrupted.
            if (autoWhatsapp && !autoCall && !cleanPhone.isEmpty()) {
                whatsappLaunched = launchWhatsAppIntent(
                    ctx,
                    buildWhatsappUri(cleanPhone, smsBody)
                );
            }

            JSObject ret = new JSObject();
            ret.put("smsSent", smsSent);
            ret.put("callPlaced", callPlaced);
            ret.put("whatsappLaunched", whatsappLaunched);
            ret.put("callPermissionGranted", callPhoneGranted);
            call.resolve(ret);
        }

        @PluginMethod
        public void openEmergencyWhatsapp(PluginCall call) {
            String cleanPhone = normalizeEmergencyPhone(call.getString("phone", ""));
            String message = call.getString("message", "");
            String smsBody = (message != null && !message.trim().isEmpty())
                ? message.trim()
                : "EMERGENCY: I need assistance.";

            boolean whatsappLaunched = launchWhatsAppIntent(
                getContext(),
                buildWhatsappUri(cleanPhone, smsBody)
            );

            JSObject ret = new JSObject();
            ret.put("whatsappLaunched", whatsappLaunched);
            call.resolve(ret);
        }

        private boolean launchWhatsAppIntent(Context ctx, Uri waUri) {
            String[] packages = new String[] { "com.whatsapp", "com.whatsapp.w4b" };
            for (String pkg : packages) {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, waUri);
                    intent.setPackage(pkg);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                    return true;
                } catch (ActivityNotFoundException ignored) {
                    // Try next package or fallback below.
                } catch (Exception ignored) {
                    return false;
                }
            }

            try {
                Intent fallbackIntent = new Intent(Intent.ACTION_VIEW, waUri);
                fallbackIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(fallbackIntent);
                return true;
            } catch (Exception ignored) {
                return false;
            }
        }
    }
}
