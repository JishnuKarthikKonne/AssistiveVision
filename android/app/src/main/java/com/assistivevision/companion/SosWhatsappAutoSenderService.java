package com.assistivevision.companion;

import android.Manifest;
import android.accessibilityservice.AccessibilityService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import androidx.core.content.ContextCompat;
import java.util.List;

/**
 * Scoped AccessibilityService that stays completely dormant (armedUntilTimestamp == 0)
 * except for a 15-second window during Emergency SOS to auto-click WhatsApp Send
 * and immediately place the emergency voice call.
 */
public class SosWhatsappAutoSenderService extends AccessibilityService {

    public static volatile long armedUntilTimestamp = 0L;
    private static volatile String pendingCallPhone = "";
    private static volatile boolean pendingAutoCall = false;
    private static volatile SosWhatsappAutoSenderService activeInstance = null;

    public static void arm(String cleanPhone, boolean autoCall) {
        pendingCallPhone = cleanPhone != null ? cleanPhone : "";
        pendingAutoCall = autoCall;
        armedUntilTimestamp = System.currentTimeMillis() + 15000L;
    }

    public static void disarm() {
        armedUntilTimestamp = 0L;
        pendingCallPhone = "";
        pendingAutoCall = false;
    }

    public static boolean isServiceEnabled(Context context) {
        if (activeInstance != null) {
            return true;
        }
        if (context == null) {
            return false;
        }
        try {
            int enabled = Settings.Secure.getInt(
                context.getContentResolver(),
                Settings.Secure.ACCESSIBILITY_ENABLED,
                0
            );
            if (enabled != 1) {
                return false;
            }
            String enabledServices = Settings.Secure.getString(
                context.getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            );
            if (enabledServices == null || enabledServices.isEmpty()) {
                return false;
            }
            ComponentName target = new ComponentName(
                context,
                SosWhatsappAutoSenderService.class
            );
            TextUtils.SimpleStringSplitter splitter =
                new TextUtils.SimpleStringSplitter(':');
            splitter.setString(enabledServices);
            while (splitter.hasNext()) {
                String item = splitter.next();
                ComponentName parsed = ComponentName.unflattenFromString(item);
                if (parsed != null && parsed.equals(target)) {
                    return true;
                }
            }
        } catch (Exception ignored) {
            // Ignore settings query issues.
        }
        return false;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        activeInstance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (System.currentTimeMillis() >= armedUntilTimestamp) {
            return;
        }
        if (event == null || event.getPackageName() == null) {
            return;
        }
        String pkg = event.getPackageName().toString();
        if (!"com.whatsapp".equals(pkg) && !"com.whatsapp.w4b".equals(pkg)) {
            return;
        }

        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) {
            return;
        }

        AccessibilityNodeInfo sendNode = findWhatsappSendButton(root);
        if (sendNode == null) {
            return;
        }

        // Disarm immediately before clicking so it never triggers more than once.
        armedUntilTimestamp = 0L;
        final String targetPhone = pendingCallPhone;
        final boolean shouldCall = pendingAutoCall;
        pendingCallPhone = "";
        pendingAutoCall = false;

        boolean clicked = sendNode.performAction(AccessibilityNodeInfo.ACTION_CLICK);
        if (!clicked && sendNode.getParent() != null) {
            sendNode.getParent().performAction(AccessibilityNodeInfo.ACTION_CLICK);
        }

        if (shouldCall && targetPhone != null && !targetPhone.isEmpty()) {
            new Handler(Looper.getMainLooper()).postDelayed(
                () -> placeEmergencyCallFromService(targetPhone),
                700
            );
        }
    }

    private AccessibilityNodeInfo findWhatsappSendButton(AccessibilityNodeInfo root) {
        String[] viewIds = new String[] {
            "com.whatsapp:id/send",
            "com.whatsapp.w4b:id/send"
        };
        for (String id : viewIds) {
            List<AccessibilityNodeInfo> nodes =
                root.findAccessibilityNodeInfosByViewId(id);
            if (nodes != null) {
                for (AccessibilityNodeInfo node : nodes) {
                    if (node != null && node.isEnabled() && node.isVisibleToUser()) {
                        if (node.isClickable()) {
                            return node;
                        }
                        AccessibilityNodeInfo parent = node.getParent();
                        if (parent != null && parent.isClickable()) {
                            return parent;
                        }
                    }
                }
            }
        }
        return findSendByContentDescription(root);
    }

    private AccessibilityNodeInfo findSendByContentDescription(
        AccessibilityNodeInfo node
    ) {
        if (node == null) {
            return null;
        }
        CharSequence desc = node.getContentDescription();
        if (desc != null && "Send".equalsIgnoreCase(desc.toString().trim())) {
            if (node.isClickable() && node.isEnabled()) {
                return node;
            }
            AccessibilityNodeInfo parent = node.getParent();
            if (parent != null && parent.isClickable() && parent.isEnabled()) {
                return parent;
            }
        }
        int childCount = node.getChildCount();
        for (int i = 0; i < childCount; i += 1) {
            AccessibilityNodeInfo match = findSendByContentDescription(
                node.getChild(i)
            );
            if (match != null) {
                return match;
            }
        }
        return null;
    }

    private void placeEmergencyCallFromService(String cleanPhone) {
        boolean callGranted =
            ContextCompat.checkSelfPermission(this, Manifest.permission.CALL_PHONE) ==
            PackageManager.PERMISSION_GRANTED;
        Intent intent = new Intent(
            callGranted ? Intent.ACTION_CALL : Intent.ACTION_DIAL,
            Uri.parse("tel:" + cleanPhone)
        );
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(intent);
        } catch (Exception ignored) {
            // Ignore activity launch failures if device has no dialer.
        }
    }

    @Override
    public void onInterrupt() {
        disarm();
    }

    @Override
    public boolean onUnbind(Intent intent) {
        activeInstance = null;
        disarm();
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        activeInstance = null;
        disarm();
        super.onDestroy();
    }
}
