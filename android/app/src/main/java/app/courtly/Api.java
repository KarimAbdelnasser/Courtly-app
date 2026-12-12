package app.courtly;

import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.UnsupportedEncodingException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Courtly API client: HttpURLConnection + org.json, no dependencies.
 * All calls are async; callbacks run on the main thread.
 *
 * Endpoints:
 *   POST   /api/auth/login | /api/auth/register  {email,password[,name]} -> {token,user}
 *   GET    /api/venues
 *   GET    /api/availability?venueId=&date=yyyy-MM-dd
 *   POST   /api/holds                            {slotId}
 *   POST   /api/holds/:id/confirm
 *   GET    /api/bookings/me
 *   DELETE /api/bookings/:id
 *   GET    /api/open-games
 *   POST   /api/open-games/:id/join              (assumed; see README)
 * Authenticated calls send "Authorization: Bearer <JWT>".
 */
public final class Api {

    public interface Callback {
        void onSuccess(int status, JSONObject json);

        /** @param status HTTP status, or 0 for a network/parse failure. */
        void onError(int status, String message);
    }

    private final Session session;
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final Handler main = new Handler(Looper.getMainLooper());

    public Api(Session session) {
        this.session = session;
    }

    // --- Typed endpoints -----------------------------------------------------

    public void login(String email, String password, Callback cb) {
        JSONObject body = new JSONObject();
        put(body, "email", email);
        put(body, "password", password);
        request("POST", "/api/auth/login", body, false, cb);
    }

    public void register(String name, String email, String password, Callback cb) {
        JSONObject body = new JSONObject();
        put(body, "name", name);
        put(body, "email", email);
        put(body, "password", password);
        request("POST", "/api/auth/register", body, false, cb);
    }

    public void venues(Callback cb) {
        request("GET", "/api/venues", null, true, cb);
    }

    public void availability(String venueId, String date, Callback cb) {
        String path = "/api/availability?venueId=" + encode(venueId)
                + "&date=" + encode(date);
        request("GET", path, null, true, cb);
    }

    public void hold(String slotId, Callback cb) {
        JSONObject body = new JSONObject();
        put(body, "slotId", slotId);
        request("POST", "/api/holds", body, true, cb);
    }

    public void confirmHold(String holdId, Callback cb) {
        request("POST", "/api/holds/" + encodePath(holdId) + "/confirm",
                new JSONObject(), true, cb);
    }

    public void myBookings(Callback cb) {
        request("GET", "/api/bookings/me", null, true, cb);
    }

    public void cancelBooking(String bookingId, Callback cb) {
        request("DELETE", "/api/bookings/" + encodePath(bookingId), null, true, cb);
    }

    public void openGames(Callback cb) {
        request("GET", "/api/open-games", null, true, cb);
    }

    public void joinOpenGame(String gameId, Callback cb) {
        request("POST", "/api/open-games/" + encodePath(gameId) + "/join",
                new JSONObject(), true, cb);
    }

    // --- Transport -----------------------------------------------------------

    public void request(String method, String path, JSONObject body,
                        boolean authenticated, Callback cb) {
        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(session.baseUrl() + path);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod(method);
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(20000);
                conn.setRequestProperty("Accept", "application/json");
                if (authenticated) {
                    String token = session.token();
                    if (token != null && !token.isEmpty()) {
                        conn.setRequestProperty("Authorization", "Bearer " + token);
                    }
                }
                if (body != null && !"GET".equals(method) && !"DELETE".equals(method)) {
                    byte[] payload = body.toString().getBytes(StandardCharsets.UTF_8);
                    conn.setDoOutput(true);
                    conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                    conn.setFixedLengthStreamingMode(payload.length);
                    try (OutputStream out = conn.getOutputStream()) {
                        out.write(payload);
                    }
                }
                int status = conn.getResponseCode();
                String text = readAll(status >= 400
                        ? conn.getErrorStream() : conn.getInputStream());
                JSONObject json = parse(text);
                if (status >= 200 && status < 300) {
                    main.post(() -> cb.onSuccess(status, json));
                } else {
                    String message = errorMessage(json, status);
                    main.post(() -> cb.onError(status, message));
                }
            } catch (IOException | RuntimeException e) {
                main.post(() -> cb.onError(0, null));
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    private static String readAll(InputStream in) throws IOException {
        if (in == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
        }
        return sb.toString();
    }

    /** Normalizes array / empty / plain-text responses into a JSONObject. */
    private static JSONObject parse(String text) {
        if (text == null || text.trim().isEmpty()) {
            return new JSONObject();
        }
        String trimmed = text.trim();
        try {
            if (trimmed.startsWith("[")) {
                JSONObject wrapper = new JSONObject();
                wrapper.put("data", new JSONArray(trimmed));
                return wrapper;
            }
            return new JSONObject(trimmed);
        } catch (JSONException e) {
            JSONObject wrapper = new JSONObject();
            put(wrapper, "message", trimmed);
            return wrapper;
        }
    }

    private static String errorMessage(JSONObject json, int status) {
        String message = firstString(json, "message", "error", "detail");
        if (message != null && !message.isEmpty()) {
            return message;
        }
        return "HTTP " + status;
    }

    private static String encode(String value) {
        try {
            return URLEncoder.encode(value == null ? "" : value, "UTF-8");
        } catch (UnsupportedEncodingException e) {
            return value == null ? "" : value;
        }
    }

    private static String encodePath(String value) {
        return encode(value).replace("+", "%20");
    }

    private static void put(JSONObject obj, String key, Object value) {
        try {
            obj.put(key, value);
        } catch (JSONException ignored) {
            // Keys are compile-time constants; this cannot happen in practice.
        }
    }

    // --- Lenient JSON accessors (tolerate API shape variations) --------------

    /** First non-empty string among keys; numbers are stringified. */
    public static String firstString(JSONObject obj, String... keys) {
        if (obj == null) {
            return null;
        }
        for (String key : keys) {
            if (obj.has(key) && !obj.isNull(key)) {
                String value = String.valueOf(obj.opt(key)).trim();
                if (!value.isEmpty() && !"null".equals(value)) {
                    return value;
                }
            }
        }
        return null;
    }

    /** Array under any of keys, or obj.data, or an empty array. */
    public static JSONArray firstArray(JSONObject obj, String... keys) {
        if (obj != null) {
            for (String key : keys) {
                JSONArray arr = obj.optJSONArray(key);
                if (arr != null) {
                    return arr;
                }
            }
            JSONArray data = obj.optJSONArray("data");
            if (data != null) {
                return data;
            }
        }
        return new JSONArray();
    }

    /** Nested object under key, or null. */
    public static JSONObject child(JSONObject obj, String key) {
        return obj == null ? null : obj.optJSONObject(key);
    }
}
