package app.courtly;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Color;

/**
 * Courtly design language, matching the web app: deep green / ink with a
 * lime-volt accent. Light and dark variants follow the system setting
 * (values-night theme + the palette resolved here).
 */
public final class Theme {

    public final boolean dark;
    public final int bg;
    public final int surface;
    public final int surfaceMuted;
    public final int ink;        // primary text
    public final int muted;      // secondary text
    public final int border;
    public final int volt;       // accent fill
    public final int onVolt;     // text on volt
    public final int deepGreen;  // hero / header fill
    public final int onDeep;     // text on deep green
    public final int danger;

    private Theme(boolean dark) {
        this.dark = dark;
        if (dark) {
            bg = Color.parseColor("#08130E");
            surface = Color.parseColor("#12241B");
            surfaceMuted = Color.parseColor("#1A2F24");
            ink = Color.parseColor("#F2F5EC");
            muted = Color.parseColor("#A7B8AC");
            border = Color.parseColor("#274033");
            volt = Color.parseColor("#C6F135");
            onVolt = Color.parseColor("#0B1F17");
            deepGreen = Color.parseColor("#0E3B2A");
            onDeep = Color.parseColor("#F2F5EC");
            danger = Color.parseColor("#FF8A7A");
        } else {
            bg = Color.parseColor("#F7F8F3");
            surface = Color.parseColor("#FFFFFF");
            surfaceMuted = Color.parseColor("#EDF1E4");
            ink = Color.parseColor("#0B1F17");
            muted = Color.parseColor("#5A6B60");
            border = Color.parseColor("#DCE3D2");
            volt = Color.parseColor("#C6F135");
            onVolt = Color.parseColor("#0B1F17");
            deepGreen = Color.parseColor("#0E3B2A");
            onDeep = Color.parseColor("#F2F5EC");
            danger = Color.parseColor("#B3261E");
        }
    }

    public static Theme of(Context context) {
        int mode = context.getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK;
        return new Theme(mode == Configuration.UI_MODE_NIGHT_YES);
    }
}
