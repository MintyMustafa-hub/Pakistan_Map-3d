package com.pakistan3datlas.app;

import android.graphics.Color;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Colours the window behind the status and navigation bars, where an older web view cannot draw. */
@CapacitorPlugin(name = "AtlasShell")
public class AtlasShellPlugin extends Plugin {

    @PluginMethod
    public void setBackground(PluginCall call) {
        int color = Color.parseColor(call.getString("color", "#0b3b2e"));
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().getDecorView().setBackgroundColor(color);
            call.resolve();
        });
    }
}
