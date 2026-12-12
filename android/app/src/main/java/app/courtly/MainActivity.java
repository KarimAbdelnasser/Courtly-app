package app.courtly;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/**
 * Courtly single-activity app. Screens (auth, venues, venue detail with
 * date/slot picker, my bookings, open games) are built programmatically with
 * the framework UI toolkit — no WebView, no AndroidX. Cards size to content;
 * the page scrolls. Light/dark follows the system via Theme.
 */
public class MainActivity extends Activity {

    private Theme theme;
    private Session session;
    private Api api;

    private LinearLayout root;
    private LinearLayout navRow;
    private LinearLayout content;

    private String screen = "venues";
    private JSONObject currentVenue;
    private String selectedDateIso;
    private final List<JSONObject> venueCache = new ArrayList<>();
    private boolean registerMode = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        theme = Theme.of(this);
        session = new Session(this);
        api = new Api(session);
        buildShell();
        if (session.isSignedIn()) {
            showVenues();
        } else {
            showAuth();
        }
    }

    @Override
    public void onBackPressed() {
        if ("detail".equals(screen)) {
            showVenues();
        } else {
            super.onBackPressed();
        }
    }

    // --- Shell ---------------------------------------------------------------

    private void buildShell() {
        root = Ui.column(this);
        root.setBackgroundColor(theme.bg);

        // Header: wordmark + volt ball dot + sign out
        LinearLayout header = Ui.row(this);
        int pad = Ui.dp(this, 20);
        header.setPadding(pad, Ui.dp(this, 18), pad, Ui.dp(this, 6));
        TextView logo = Ui.text(this, theme, "Courtly", 24, theme.ink, true);
        header.addView(logo, Ui.wrap(this, 8));
        TextView dot = Ui.text(this, theme, "●", 14, theme.volt, true);
        header.addView(dot, Ui.wrap(this, 0));
        View flex = new View(this);
        header.addView(flex, new LinearLayout.LayoutParams(
                0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        Button signOut = Ui.chip(this, theme, getString(R.string.sign_out), false);
        signOut.setOnClickListener(v -> {
            session.clear();
            venueCache.clear();
            showAuth();
        });
        header.addView(signOut, Ui.wrap(this, 0));
        root.addView(header, Ui.block(this, 4));

        // Nav chips
        navRow = Ui.row(this);
        navRow.setPadding(pad, Ui.dp(this, 4), pad, Ui.dp(this, 10));
        root.addView(navRow, Ui.block(this, 0));

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        content = Ui.column(this);
        content.setPadding(pad, Ui.dp(this, 6), pad, Ui.dp(this, 32));
        scroll.addView(content, new ScrollView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(scroll, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        setContentView(root);
    }

    private void renderNav() {
        navRow.removeAllViews();
        if (!session.isSignedIn()) {
            navRow.setVisibility(View.GONE);
            return;
        }
        navRow.setVisibility(View.VISIBLE);
        navRow.addView(navChip(R.string.venues, "venues"), Ui.wrap(this, 8));
        navRow.addView(navChip(R.string.my_bookings, "bookings"), Ui.wrap(this, 8));
        navRow.addView(navChip(R.string.open_games, "games"), Ui.wrap(this, 0));
    }

    private Button navChip(int labelRes, String target) {
        boolean selected = target.equals(screen)
                || ("detail".equals(screen) && "venues".equals(target));
        Button chip = Ui.chip(this, theme, getString(labelRes), selected);
        chip.setOnClickListener(v -> {
            if ("venues".equals(target)) {
                showVenues();
            } else if ("bookings".equals(target)) {
                showBookings();
            } else {
                showOpenGames();
            }
        });
        return chip;
    }

    private void setScreen(String name) {
        screen = name;
        content.removeAllViews();
        renderNav();
    }


    private void showError(String message, Runnable retry) {
        content.removeAllViews();
        LinearLayout card = Ui.card(this, theme);
        card.addView(Ui.heading(this, theme, getString(R.string.error_generic)),
                Ui.block(this, 6));
        card.addView(Ui.muted(this, theme,
                message == null || message.isEmpty()
                        ? getString(R.string.error_network) : message),
                Ui.block(this, 14));
        if (retry != null) {
            Button retryBtn = Ui.primaryButton(this, theme, getString(R.string.retry));
            retryBtn.setOnClickListener(v -> retry.run());
            card.addView(retryBtn, Ui.block(this, 0));
        }
        content.addView(card, Ui.block(this, 0));
    }

    private void showEmpty(String message) {
        LinearLayout card = Ui.card(this, theme);
        card.addView(Ui.body(this, theme, message), Ui.block(this, 0));
        content.addView(card, Ui.block(this, 0));
    }

    /** Central API error handling: 401 ends the session. */
    private void handleError(int status, String message, Runnable retry) {
        if (status == 401 && session.isSignedIn()) {
            session.clear();
            toast(getString(R.string.session_expired));
            showAuth();
            return;
        }
        showError(status == 0 ? getString(R.string.error_network) : message, retry);
    }

    private void toast(String message) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show();
    }

    // --- Auth ----------------------------------------------------------------

    private void showAuth() {
        setScreen("auth");

        LinearLayout hero = Ui.column(this);
        hero.setBackground(Ui.rounded(theme.deepGreen, 0, 24, this));
        int pad = Ui.dp(this, 22);
        hero.setPadding(pad, pad, pad, pad);
        hero.addView(Ui.text(this, theme, "Courtly", 32, theme.volt, true),
                Ui.block(this, 4));
        hero.addView(Ui.text(this, theme, getString(R.string.tagline), 16,
                theme.onDeep, false), Ui.block(this, 0));
        content.addView(hero, Ui.block(this, 20));

        content.addView(Ui.title(this, theme, getString(registerMode
                ? R.string.create_account : R.string.sign_in)), Ui.block(this, 16));

        final EditText nameInput = Ui.input(this, theme, getString(R.string.name),
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PERSON_NAME);
        if (registerMode) {
            content.addView(nameInput, Ui.block(this, 12));
        }
        final EditText emailInput = Ui.emailInput(this, theme, getString(R.string.email));
        content.addView(emailInput, Ui.block(this, 12));
        final EditText passwordInput = Ui.passwordInput(
                this, theme, getString(R.string.password));
        content.addView(passwordInput, Ui.block(this, 12));
        final EditText serverInput = Ui.input(this, theme,
                getString(R.string.server_url),
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        serverInput.setText(session.baseUrl());
        content.addView(serverInput, Ui.block(this, 18));

        Button submit = Ui.primaryButton(this, theme, getString(registerMode
                ? R.string.create_account : R.string.sign_in));
        submit.setOnClickListener(v -> submitAuth(
                nameInput.getText().toString().trim(),
                emailInput.getText().toString().trim(),
                passwordInput.getText().toString(),
                serverInput.getText().toString().trim(),
                submit));
        content.addView(submit, Ui.block(this, 14));

        Button toggle = Ui.secondaryButton(this, theme, getString(registerMode
                ? R.string.have_account : R.string.no_account));
        toggle.setOnClickListener(v -> {
            registerMode = !registerMode;
            showAuth();
        });
        content.addView(toggle, Ui.block(this, 0));
    }

    private void submitAuth(String name, String email, String password,
                            String serverUrl, Button submit) {
        if (email.isEmpty() || password.isEmpty() || (registerMode && name.isEmpty())) {
            toast(getString(R.string.error_fields));
            return;
        }
        if (!email.contains("@") || !email.contains(".")) {
            toast(getString(R.string.error_email));
            return;
        }
        if (password.length() < 6) {
            toast(getString(R.string.error_password_short));
            return;
        }
        if (!serverUrl.isEmpty() && !serverUrl.startsWith("https://")) {
            // HTTPS only (network security config blocks cleartext).
            toast(getString(R.string.error_network));
            return;
        }
        session.setBaseUrl(serverUrl);
        submit.setEnabled(false);
        Api.Callback cb = new Api.Callback() {
            @Override
            public void onSuccess(int status, JSONObject json) {
                String token = Api.firstString(json, "token", "accessToken", "jwt");
                JSONObject data = Api.child(json, "data");
                if (token == null && data != null) {
                    token = Api.firstString(data, "token", "accessToken", "jwt");
                }
                if (token == null) {
                    submit.setEnabled(true);
                    toast(getString(R.string.error_generic));
                    return;
                }
                JSONObject user = Api.child(json, "user");
                if (user == null && data != null) {
                    user = Api.child(data, "user");
                }
                String label = user == null ? email
                        : firstNonEmpty(Api.firstString(user, "name", "fullName"),
                                Api.firstString(user, "email"), email);
                session.save(token, label);
                registerMode = false;
                showVenues();
            }

            @Override
            public void onError(int status, String message) {
                submit.setEnabled(true);
                toast(status == 0 ? getString(R.string.error_network)
                        : firstNonEmpty(message, getString(R.string.error_generic)));
            }
        };
        if (registerMode) {
            api.register(name, email, password, cb);
        } else {
            api.login(email, password, cb);
        }
    }

    // --- Venues --------------------------------------------------------------

    private void showVenues() {
        setScreen("venues");
        content.addView(Ui.title(this, theme, getString(R.string.venues)),
                Ui.block(this, 4));
        String user = session.userLabel();
        if (!user.isEmpty()) {
            content.addView(Ui.muted(this, theme, user), Ui.block(this, 14));
        }
        EditText search = Ui.input(this, theme, getString(R.string.search_venues),
                InputType.TYPE_CLASS_TEXT);
        content.addView(search, Ui.block(this, 16));

        LinearLayout list = Ui.column(this);
        content.addView(list, Ui.block(this, 0));

        search.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {
            }

            @Override
            public void onTextChanged(CharSequence s, int a, int b, int c) {
                renderVenueList(list, s.toString());
            }

            @Override
            public void afterTextChanged(Editable s) {
            }
        });

        if (!venueCache.isEmpty()) {
            renderVenueList(list, "");
        } else {
            list.addView(Ui.muted(this, theme, getString(R.string.loading)),
                    Ui.block(this, 0));
        }
        api.venues(new Api.Callback() {
            @Override
            public void onSuccess(int status, JSONObject json) {
                venueCache.clear();
                JSONArray arr = Api.firstArray(json, "venues", "items", "results");
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject venue = arr.optJSONObject(i);
                    if (venue != null) {
                        venueCache.add(venue);
                    }
                }
                if ("venues".equals(screen)) {
                    renderVenueList(list, search.getText().toString());
                }
            }

            @Override
            public void onError(int status, String message) {
                if (venueCache.isEmpty() && "venues".equals(screen)) {
                    handleError(status, message, MainActivity.this::showVenues);
                }
            }
        });
    }

    private void renderVenueList(LinearLayout list, String query) {
        list.removeAllViews();
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        int shown = 0;
        for (JSONObject venue : venueCache) {
            String name = firstNonEmpty(Api.firstString(venue, "name", "title"), "—");
            String place = joinNonEmpty(" · ",
                    Api.firstString(venue, "area", "city", "district"),
                    Api.firstString(venue, "address", "location"));
            if (!q.isEmpty()
                    && !(name + " " + place).toLowerCase(Locale.ROOT).contains(q)) {
                continue;
            }
            shown++;
            LinearLayout card = Ui.card(this, theme);
            card.addView(Ui.heading(this, theme, name), Ui.block(this, 4));
            if (!place.isEmpty()) {
                card.addView(Ui.muted(this, theme, place), Ui.block(this, 8));
            }
            String meta = joinNonEmpty("  ·  ",
                    priceLabel(venue),
                    ratingLabel(venue),
                    courtsLabel(venue));
            if (!meta.isEmpty()) {
                card.addView(Ui.text(this, theme, meta, 14, theme.ink, true),
                        Ui.block(this, 0));
            }
            card.setOnClickListener(v -> showVenueDetail(venue));
            list.addView(card, Ui.block(this, 12));
        }
        if (shown == 0) {
            LinearLayout card = Ui.card(this, theme);
            card.addView(Ui.body(this, theme, getString(R.string.no_venues)),
                    Ui.block(this, 0));
            list.addView(card, Ui.block(this, 0));
        }
    }

    // --- Venue detail + slot picker ------------------------------------------

    private void showVenueDetail(JSONObject venue) {
        currentVenue = venue;
        setScreen("detail");

        Button back = Ui.chip(this, theme, "‹ " + getString(R.string.back), false);
        back.setOnClickListener(v -> showVenues());
        content.addView(back, Ui.wrap(this, 0));
        content.addView(Ui.spacer(this, 14));

        String name = firstNonEmpty(Api.firstString(venue, "name", "title"), "—");
        content.addView(Ui.title(this, theme, name), Ui.block(this, 4));
        String place = joinNonEmpty(" · ",
                Api.firstString(venue, "area", "city", "district"),
                Api.firstString(venue, "address", "location"));
        if (!place.isEmpty()) {
            content.addView(Ui.muted(this, theme, place), Ui.block(this, 8));
        }
        String description = Api.firstString(venue, "description", "about");
        if (description != null) {
            content.addView(Ui.body(this, theme, description), Ui.block(this, 8));
        }
        String meta = joinNonEmpty("  ·  ",
                priceLabel(venue), ratingLabel(venue), courtsLabel(venue));
        if (!meta.isEmpty()) {
            content.addView(Ui.text(this, theme, meta, 14, theme.ink, true),
                    Ui.block(this, 18));
        }

        content.addView(Ui.heading(this, theme, getString(R.string.pick_date)),
                Ui.block(this, 10));

        // Next 7 days as chips in a horizontal scroller.
        HorizontalScrollView scroller = new HorizontalScrollView(this);
        scroller.setHorizontalScrollBarEnabled(false);
        LinearLayout dateRow = Ui.row(this);
        scroller.addView(dateRow, new HorizontalScrollView.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        content.addView(scroller, Ui.block(this, 18));

        LinearLayout slotsBox = Ui.column(this);

        SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        SimpleDateFormat label = new SimpleDateFormat("EEE d MMM", Locale.getDefault());
        Calendar day = Calendar.getInstance();
        List<Button> dateChips = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            final String dateIso = iso.format(day.getTime());
            if (i == 0) {
                selectedDateIso = dateIso;
            }
            Button chip = Ui.chip(this, theme, label.format(day.getTime()), i == 0);
            chip.setOnClickListener(v -> {
                selectedDateIso = dateIso;
                for (Button other : dateChips) {
                    restyleChip(other, other == chip);
                }
                loadSlots(slotsBox);
            });
            dateChips.add(chip);
            dateRow.addView(chip, Ui.wrap(this, 8));
            day.add(Calendar.DAY_OF_MONTH, 1);
        }

        content.addView(Ui.heading(this, theme, getString(R.string.pick_slot)),
                Ui.block(this, 10));
        content.addView(slotsBox, Ui.block(this, 0));
        loadSlots(slotsBox);
    }

    private void restyleChip(Button chip, boolean selected) {
        if (selected) {
            chip.setBackground(Ui.rounded(theme.volt, 0, 999, this));
            chip.setTextColor(theme.onVolt);
        } else {
            chip.setBackground(Ui.rounded(theme.surface, theme.border, 999, this));
            chip.setTextColor(theme.ink);
        }
    }

    private void loadSlots(LinearLayout slotsBox) {
        slotsBox.removeAllViews();
        slotsBox.addView(Ui.muted(this, theme, getString(R.string.loading)),
                Ui.block(this, 0));
        String venueId = Api.firstString(currentVenue, "id", "_id", "venueId");
        final String requestedDate = selectedDateIso;
        api.availability(venueId, requestedDate, new Api.Callback() {
            @Override
            public void onSuccess(int status, JSONObject json) {
                if (!"detail".equals(screen) || !requestedDate.equals(selectedDateIso)) {
                    return; // stale response
                }
                renderSlots(slotsBox, Api.firstArray(json, "slots", "availability", "items"));
            }

            @Override
            public void onError(int status, String message) {
                if (!"detail".equals(screen)) {
                    return;
                }
                if (status == 401) {
                    handleError(status, message, null);
                    return;
                }
                slotsBox.removeAllViews();
                slotsBox.addView(Ui.muted(MainActivity.this, theme,
                        status == 0 ? getString(R.string.error_network)
                                : firstNonEmpty(message,
                                        getString(R.string.error_generic))),
                        Ui.block(MainActivity.this, 12));
                Button retry = Ui.secondaryButton(MainActivity.this, theme,
                        getString(R.string.retry));
                retry.setOnClickListener(v -> loadSlots(slotsBox));
                slotsBox.addView(retry, Ui.block(MainActivity.this, 0));
            }
        });
    }

    private void renderSlots(LinearLayout slotsBox, JSONArray slots) {
        slotsBox.removeAllViews();
        if (slots.length() == 0) {
            LinearLayout card = Ui.card(this, theme);
            card.addView(Ui.body(this, theme, getString(R.string.no_slots)),
                    Ui.block(this, 0));
            slotsBox.addView(card, Ui.block(this, 0));
            return;
        }
        // Two slot buttons per row, each sized to content height.
        LinearLayout row = null;
        int shown = 0;
        for (int i = 0; i < slots.length(); i++) {
            JSONObject slot = slots.optJSONObject(i);
            if (slot == null) {
                continue;
            }
            if (shown % 2 == 0) {
                row = Ui.row(this);
                slotsBox.addView(row, Ui.block(this, 10));
            }
            boolean available = isSlotAvailable(slot);
            String time = joinNonEmpty(" – ",
                    timeLabel(Api.firstString(slot, "startTime", "start", "time", "from")),
                    timeLabel(Api.firstString(slot, "endTime", "end", "to")));
            String court = Api.firstString(slot, "courtName", "court", "court_name");
            String price = money(Api.firstString(slot, "price", "pricePerHour"),
                    Api.firstString(slot, "currency"));
            String labelText = joinNonEmpty("\n",
                    firstNonEmpty(time, "—"), court, price);
            Button slotBtn = available
                    ? Ui.secondaryButton(this, theme, labelText)
                    : Ui.chip(this, theme, labelText, false);
            slotBtn.setEnabled(available);
            if (!available) {
                slotBtn.setTextColor(theme.muted);
            }
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                    0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
            p.setMarginEnd(Ui.dp(this, shown % 2 == 0 ? 10 : 0));
            if (available) {
                final JSONObject chosen = slot;
                slotBtn.setOnClickListener(v -> confirmHoldFlow(chosen, labelText));
            }
            row.addView(slotBtn, p);
            shown++;
        }
    }

    private boolean isSlotAvailable(JSONObject slot) {
        if (slot.has("available")) {
            return slot.optBoolean("available", true);
        }
        if (slot.has("isAvailable")) {
            return slot.optBoolean("isAvailable", true);
        }
        String status = Api.firstString(slot, "status", "state");
        if (status == null) {
            return true;
        }
        String s = status.toLowerCase(Locale.ROOT);
        return s.equals("available") || s.equals("free") || s.equals("open");
    }

    /** Hold -> confirm, exactly as the API contract specifies. */
    private void confirmHoldFlow(JSONObject slot, String labelText) {
        String slotId = Api.firstString(slot, "id", "slotId", "_id");
        if (slotId == null) {
            toast(getString(R.string.error_generic));
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle(getString(R.string.book_slot))
                .setMessage(labelText + "\n" + selectedDateIso)
                .setPositiveButton(getString(R.string.hold), (dialog, which) ->
                        api.hold(slotId, new Api.Callback() {
                            @Override
                            public void onSuccess(int status, JSONObject json) {
                                String holdId = extractId(json, "hold");
                                if (holdId == null) {
                                    toast(getString(R.string.error_generic));
                                    return;
                                }
                                new AlertDialog.Builder(MainActivity.this)
                                        .setTitle(getString(R.string.confirm_booking))
                                        .setMessage(getString(R.string.held_message))
                                        .setPositiveButton(
                                                getString(R.string.confirm_booking),
                                                (d2, w2) -> confirmHold(holdId))
                                        .setNegativeButton(getString(R.string.no), null)
                                        .show();
                            }

                            @Override
                            public void onError(int status, String message) {
                                toast(status == 0
                                        ? getString(R.string.error_network)
                                        : firstNonEmpty(message,
                                                getString(R.string.error_generic)));
                                if (status == 401) {
                                    handleError(status, message, null);
                                }
                            }
                        }))
                .setNegativeButton(getString(R.string.no), null)
                .show();
    }

    private void confirmHold(String holdId) {
        api.confirmHold(holdId, new Api.Callback() {
            @Override
            public void onSuccess(int status, JSONObject json) {
                toast(getString(R.string.booked_message));
                showBookings();
            }

            @Override
            public void onError(int status, String message) {
                if (status == 401) {
                    handleError(status, message, null);
                } else {
                    toast(status == 0 ? getString(R.string.error_network)
                            : firstNonEmpty(message, getString(R.string.error_generic)));
                }
            }
        });
    }

    /** id from {id} / {holdId} / {hold:{id}} / {data:{id}} shapes. */
    private String extractId(JSONObject json, String nestedKey) {
        String id = Api.firstString(json, "id", nestedKey + "Id", "_id");
        if (id != null) {
            return id;
        }
        JSONObject nested = Api.child(json, nestedKey);
        if (nested != null) {
            id = Api.firstString(nested, "id", "_id");
            if (id != null) {
                return id;
            }
        }
        JSONObject data = Api.child(json, "data");
        return data == null ? null : Api.firstString(data, "id", "_id");
    }

    // --- My bookings -----------------------------------------------------------

    private void showBookings() {
        setScreen("bookings");
        content.addView(Ui.title(this, theme, getString(R.string.my_bookings)),
                Ui.block(this, 16));
        showLoadingInto(content);
        api.myBookings(new Api.Callback() {
            @Override
            public void onSuccess(int status, JSONObject json) {
                if (!"bookings".equals(screen)) {
                    return;
                }
                content.removeAllViews();
                content.addView(Ui.title(MainActivity.this, theme,
                        getString(R.string.my_bookings)), Ui.block(MainActivity.this, 16));
                JSONArray bookings = Api.firstArray(json, "bookings", "items", "results");
                if (bookings.length() == 0) {
                    showEmpty(getString(R.string.no_bookings));
                    return;
                }
                for (int i = 0; i < bookings.length(); i++) {
                    JSONObject booking = bookings.optJSONObject(i);
                    if (booking != null) {
                        content.addView(bookingCard(booking), Ui.block(MainActivity.this, 12));
                    }
                }
            }

            @Override
            public void onError(int status, String message) {
                if ("bookings".equals(screen)) {
                    handleError(status, message, MainActivity.this::showBookings);
                }
            }
        });
    }

    private LinearLayout bookingCard(JSONObject booking) {
        LinearLayout card = Ui.card(this, theme);
        JSONObject venue = Api.child(booking, "venue");
        String venueName = firstNonEmpty(
                Api.firstString(booking, "venueName", "venue_name"),
                venue == null ? null : Api.firstString(venue, "name", "title"),
                getString(R.string.venues));
        card.addView(Ui.heading(this, theme, venueName), Ui.block(this, 4));

        String when = joinNonEmpty(" · ",
                dateLabel(Api.firstString(booking, "date", "bookingDate", "startTime", "start")),
                joinNonEmpty(" – ",
                        timeLabel(Api.firstString(booking, "startTime", "start", "time")),
                        timeLabel(Api.firstString(booking, "endTime", "end"))));
        if (!when.isEmpty()) {
            card.addView(Ui.body(this, theme, when), Ui.block(this, 4));
        }
        String status = Api.firstString(booking, "status", "state");
        String meta = joinNonEmpty("  ·  ",
                Api.firstString(booking, "courtName", "court"),
                status,
                money(Api.firstString(booking, "totalPrice", "price", "amount"),
                        Api.firstString(booking, "currency")));
        if (!meta.isEmpty()) {
            card.addView(Ui.muted(this, theme, meta), Ui.block(this, 10));
        }

        String bookingId = Api.firstString(booking, "id", "_id", "bookingId");
        String s = status == null ? "" : status.toLowerCase(Locale.ROOT);
        boolean cancellable = bookingId != null
                && !s.contains("cancel") && !s.contains("complete")
                && !s.contains("played");
        if (cancellable) {
            Button cancel = Ui.secondaryButton(this, theme,
                    getString(R.string.cancel_booking));
            cancel.setTextColor(theme.danger);
            cancel.setOnClickListener(v -> new AlertDialog.Builder(this)
                    .setTitle(getString(R.string.cancel_booking_q))
                    .setMessage(venueName + (when.isEmpty() ? "" : "\n" + when))
                    .setPositiveButton(getString(R.string.yes), (d, w) ->
                            api.cancelBooking(bookingId, new Api.Callback() {
                                @Override
                                public void onSuccess(int status2, JSONObject json) {
                                    toast(getString(R.string.cancelled_message));
                                    showBookings();
                                }

                                @Override
                                public void onError(int status2, String message) {
                                    if (status2 == 401) {
                                        handleError(status2, message, null);
                                    } else {
                                        toast(status2 == 0
                                                ? getString(R.string.error_network)
                                                : firstNonEmpty(message,
                                                        getString(R.string.error_generic)));
                                    }
                                }
                            }))
                    .setNegativeButton(getString(R.string.no), null)
                    .show());
            card.addView(cancel, Ui.block(this, 0));
        }
        return card;
    }

    // --- Open games --------------------------------------------------------------

    private void showOpenGames() {
        setScreen("games");
        content.addView(Ui.title(this, theme, getString(R.string.open_games)),
                Ui.block(this, 16));
        showLoadingInto(content);
        api.openGames(new Api.Callback() {
            @Override
            public void onSuccess(int status, JSONObject json) {
                if (!"games".equals(screen)) {
                    return;
                }
                content.removeAllViews();
                content.addView(Ui.title(MainActivity.this, theme,
                        getString(R.string.open_games)), Ui.block(MainActivity.this, 16));
                JSONArray games = Api.firstArray(json,
                        "openGames", "games", "items", "results");
                if (games.length() == 0) {
                    showEmpty(getString(R.string.no_open_games));
                    return;
                }
                for (int i = 0; i < games.length(); i++) {
                    JSONObject game = games.optJSONObject(i);
                    if (game != null) {
                        content.addView(gameCard(game), Ui.block(MainActivity.this, 12));
                    }
                }
            }

            @Override
            public void onError(int status, String message) {
                if ("games".equals(screen)) {
                    handleError(status, message, MainActivity.this::showOpenGames);
                }
            }
        });
    }

    private LinearLayout gameCard(JSONObject game) {
        LinearLayout card = Ui.card(this, theme);
        JSONObject venue = Api.child(game, "venue");
        String title = firstNonEmpty(
                Api.firstString(game, "title", "name"),
                Api.firstString(game, "venueName"),
                venue == null ? null : Api.firstString(venue, "name", "title"),
                getString(R.string.open_games));
        card.addView(Ui.heading(this, theme, title), Ui.block(this, 4));

        String when = joinNonEmpty(" · ",
                dateLabel(Api.firstString(game, "date", "startTime", "start")),
                timeLabel(Api.firstString(game, "startTime", "start", "time")));
        if (!when.isEmpty()) {
            card.addView(Ui.body(this, theme, when), Ui.block(this, 4));
        }
        String needed = Api.firstString(game,
                "playersNeeded", "spotsLeft", "neededPlayers", "openSpots");
        String meta = joinNonEmpty("  ·  ",
                Api.firstString(game, "level", "skillLevel"),
                needed == null ? null
                        : needed + " " + getString(R.string.players_needed),
                Api.firstString(game, "hostName", "organizerName"),
                money(Api.firstString(game, "pricePerPlayer", "price"),
                        Api.firstString(game, "currency")));
        if (!meta.isEmpty()) {
            card.addView(Ui.muted(this, theme, meta), Ui.block(this, 10));
        }

        String gameId = Api.firstString(game, "id", "_id", "gameId");
        if (gameId != null) {
            Button join = Ui.primaryButton(this, theme, getString(R.string.join_game));
            join.setOnClickListener(v -> {
                join.setEnabled(false);
                api.joinOpenGame(gameId, new Api.Callback() {
                    @Override
                    public void onSuccess(int status, JSONObject json) {
                        toast(getString(R.string.joined_message));
                        showOpenGames();
                    }

                    @Override
                    public void onError(int status, String message) {
                        join.setEnabled(true);
                        if (status == 401) {
                            handleError(status, message, null);
                        } else {
                            toast(status == 0 ? getString(R.string.error_network)
                                    : firstNonEmpty(message,
                                            getString(R.string.error_generic)));
                        }
                    }
                });
            });
            card.addView(join, Ui.block(this, 0));
        }
        return card;
    }

    // --- Formatting helpers --------------------------------------------------------

    private void showLoadingInto(LinearLayout parent) {
        LinearLayout box = Ui.column(this);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(0, Ui.dp(this, 32), 0, Ui.dp(this, 32));
        box.addView(new ProgressBar(this), Ui.wrap(this, 0));
        box.addView(Ui.spacer(this, 10));
        box.addView(Ui.muted(this, theme, getString(R.string.loading)), Ui.wrap(this, 0));
        parent.addView(box, Ui.block(this, 0));
    }

    private String priceLabel(JSONObject venue) {
        String price = money(Api.firstString(venue,
                        "pricePerHour", "hourlyPrice", "price", "startingPrice"),
                Api.firstString(venue, "currency"));
        return price == null ? null : price + " " + getString(R.string.per_hour);
    }

    private String ratingLabel(JSONObject venue) {
        String rating = Api.firstString(venue, "rating", "averageRating");
        return rating == null ? null : "★ " + rating;
    }

    private String courtsLabel(JSONObject venue) {
        String courts = Api.firstString(venue, "courtsCount", "courtCount", "courts");
        return courts == null ? null : courts + " " + getString(R.string.courts);
    }

    private String money(String amount, String currency) {
        if (amount == null) {
            return null;
        }
        String value = amount;
        try {
            double parsed = Double.parseDouble(amount);
            value = parsed == Math.floor(parsed)
                    ? String.valueOf((long) parsed)
                    : String.format(Locale.US, "%.2f", parsed);
        } catch (NumberFormatException ignored) {
            // Keep the server-provided string as-is.
        }
        return value + " " + firstNonEmpty(currency, "EGP");
    }

    /** "2026-12-20T18:00:00Z" / "18:00:00" -> "18:00"; passthrough otherwise. */
    private String timeLabel(String raw) {
        if (raw == null) {
            return null;
        }
        String value = raw.trim();
        int t = value.indexOf('T');
        if (t >= 0 && value.length() >= t + 6) {
            return value.substring(t + 1, t + 6);
        }
        if (value.length() >= 5 && value.charAt(2) == ':') {
            return value.substring(0, 5);
        }
        return value;
    }

    /** ISO datetime -> date part; plain dates pass through. */
    private String dateLabel(String raw) {
        if (raw == null) {
            return null;
        }
        String value = raw.trim();
        int t = value.indexOf('T');
        return t > 0 ? value.substring(0, t) : value;
    }

    private String firstNonEmpty(String... values) {
        for (String value : values) {
            if (value != null && !value.trim().isEmpty()) {
                return value;
            }
        }
        return null;
    }

    private String joinNonEmpty(String separator, String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String part : parts) {
            if (part != null && !part.trim().isEmpty()) {
                if (sb.length() > 0) {
                    sb.append(separator);
                }
                sb.append(part.trim());
            }
        }
        return sb.toString();
    }
}
