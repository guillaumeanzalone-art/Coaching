package com.gacoaching.app;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.view.Window;
import android.view.WindowManager;

import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ValebrumeDisplay")
public class ValebrumeDisplayPlugin extends Plugin {
    private boolean active;
    private boolean immersive;
    private int previousOrientation;
    private int previousBehavior;
    private int previouslyVisible;
    private int previousCutout;

    @PluginMethod
    public void enter(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            Activity activity = getActivity();
            Window window = activity.getWindow();
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
            if (!active) {
                previousOrientation = activity.getRequestedOrientation();
                previousBehavior = controller.getSystemBarsBehavior();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    previousCutout = window.getAttributes().layoutInDisplayCutoutMode;
                }
                WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(window.getDecorView());
                previouslyVisible = 0;
                for (int type : new int[]{WindowInsetsCompat.Type.statusBars(), WindowInsetsCompat.Type.navigationBars()}) {
                    if (insets == null || insets.isVisible(type)) previouslyVisible |= type;
                }
                active = true;
            }
            activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            immersive = true;
            setCutout(window, true);
            hideBars(controller);
            call.resolve();
        });
    }

    @PluginMethod
    public void fullscreen(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (active) {
                immersive = call.getBoolean("active", true);
                Window window = getActivity().getWindow();
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
                setCutout(window, immersive);
                if (immersive) hideBars(controller);
                else controller.show(WindowInsetsCompat.Type.systemBars());
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void exit(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (active) {
                active = false;
                Activity activity = getActivity();
                Window window = activity.getWindow();
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
                controller.setSystemBarsBehavior(previousBehavior);
                int bars = WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.navigationBars();
                controller.hide(bars & ~previouslyVisible);
                controller.show(previouslyVisible);
                setCutout(window, false);
                activity.setRequestedOrientation(previousOrientation);
            }
            call.resolve();
        });
    }

    @Override
    protected void handleOnResume() {
        if (active && immersive) {
            Window window = getActivity().getWindow();
            hideBars(WindowCompat.getInsetsController(window, window.getDecorView()));
        }
    }

    private void hideBars(WindowInsetsControllerCompat controller) {
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }

    private void setCutout(Window window, boolean fullscreen) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return;
        WindowManager.LayoutParams attributes = window.getAttributes();
        int mode = fullscreen
            ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            : previousCutout;
        if (attributes.layoutInDisplayCutoutMode == mode) return;
        attributes.layoutInDisplayCutoutMode = mode;
        window.setAttributes(attributes);
    }
}
