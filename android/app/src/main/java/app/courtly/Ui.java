package app.courtly;

import android.content.Context;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Small framework-UI factory: rounded cards sized to content, pill buttons
 * and chips, inputs. Everything is programmatic so the app needs no
 * AndroidX/Material dependency. RTL-safe: callers use start/end padding and
 * LinearLayout direction follows the locale automatically.
 */
public final class Ui {

    private Ui() {
    }

    public static int dp(Context c, float value) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, value, c.getResources().getDisplayMetrics()));
    }

    public static LinearLayout column(Context c) {
        LinearLayout layout = new LinearLayout(c);
        layout.setOrientation(LinearLayout.VERTICAL);
        return layout;
    }

    public static LinearLayout row(Context c) {
        LinearLayout layout = new LinearLayout(c);
        layout.setOrientation(LinearLayout.HORIZONTAL);
        layout.setGravity(Gravity.CENTER_VERTICAL);
        return layout;
    }

    /** Full-width, wrap-height layout params with a bottom margin. */
    public static LinearLayout.LayoutParams block(Context c, int bottomMarginDp) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.bottomMargin = dp(c, bottomMarginDp);
        return p;
    }

    public static LinearLayout.LayoutParams wrap(Context c, int endMarginDp) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.setMarginEnd(dp(c, endMarginDp));
        return p;
    }

    public static GradientDrawable rounded(int fill, int stroke, float radiusDp, Context c) {
        GradientDrawable d = new GradientDrawable();
        d.setShape(GradientDrawable.RECTANGLE);
        d.setColor(fill);
        d.setCornerRadius(dp(c, radiusDp));
        if (stroke != 0) {
            d.setStroke(Math.max(1, dp(c, 1)), stroke);
        }
        return d;
    }

    /** Card sized to its content (never stretched to fill the screen). */
    public static LinearLayout card(Context c, Theme t) {
        LinearLayout card = column(c);
        card.setBackground(rounded(t.surface, t.border, 20, c));
        int pad = dp(c, 18);
        card.setPadding(pad, pad, pad, pad);
        card.setElevation(dp(c, 1));
        return card;
    }

    public static TextView text(Context c, Theme t, String value, float sizeSp,
                                int color, boolean bold) {
        TextView v = new TextView(c);
        v.setText(value);
        v.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp);
        v.setTextColor(color);
        v.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        v.setLineSpacing(0, 1.15f);
        return v;
    }

    public static TextView title(Context c, Theme t, String value) {
        return text(c, t, value, 26, t.ink, true);
    }

    public static TextView heading(Context c, Theme t, String value) {
        return text(c, t, value, 18, t.ink, true);
    }

    public static TextView body(Context c, Theme t, String value) {
        return text(c, t, value, 15, t.ink, false);
    }

    public static TextView muted(Context c, Theme t, String value) {
        return text(c, t, value, 14, t.muted, false);
    }

    /** Primary volt pill button. */
    public static Button primaryButton(Context c, Theme t, String label) {
        Button b = baseButton(c, label);
        b.setBackground(rounded(t.volt, 0, 999, c));
        b.setTextColor(t.onVolt);
        return b;
    }

    /** Secondary outlined pill button. */
    public static Button secondaryButton(Context c, Theme t, String label) {
        Button b = baseButton(c, label);
        b.setBackground(rounded(t.surface, t.border, 999, c));
        b.setTextColor(t.ink);
        return b;
    }

    /** Small selectable chip (nav, dates). Selected = volt fill. */
    public static Button chip(Context c, Theme t, String label, boolean selected) {
        Button b = baseButton(c, label);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        b.setPadding(dp(c, 16), dp(c, 8), dp(c, 16), dp(c, 8));
        b.setMinHeight(dp(c, 40));
        if (selected) {
            b.setBackground(rounded(t.volt, 0, 999, c));
            b.setTextColor(t.onVolt);
        } else {
            b.setBackground(rounded(t.surface, t.border, 999, c));
            b.setTextColor(t.ink);
        }
        return b;
    }

    private static Button baseButton(Context c, String label) {
        Button b = new Button(c);
        b.setText(label);
        b.setAllCaps(false);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        b.setPadding(dp(c, 20), dp(c, 12), dp(c, 20), dp(c, 12));
        b.setMinHeight(dp(c, 48));
        b.setStateListAnimator(null);
        return b;
    }

    public static EditText input(Context c, Theme t, String hint, int inputType) {
        EditText e = new EditText(c);
        e.setHint(hint);
        e.setHintTextColor(t.muted);
        e.setTextColor(t.ink);
        e.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        e.setInputType(inputType);
        e.setSingleLine(true);
        e.setBackground(rounded(t.surface, t.border, 14, c));
        int padH = dp(c, 16);
        int padV = dp(c, 13);
        e.setPadding(padH, padV, padH, padV);
        e.setMinHeight(dp(c, 52));
        return e;
    }

    public static EditText emailInput(Context c, Theme t, String hint) {
        return input(c, t, hint,
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
    }

    public static EditText passwordInput(Context c, Theme t, String hint) {
        return input(c, t, hint,
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
    }

    public static View spacer(Context c, int heightDp) {
        View v = new View(c);
        v.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(c, heightDp)));
        return v;
    }
}
