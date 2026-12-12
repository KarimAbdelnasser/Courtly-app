package app.courtly;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Persists the JWT, the signed-in user label and the (configurable) API base
 * URL. The token is encrypted at rest with an AES-GCM key held in the
 * Android Keystore, so no third-party crypto/storage dependency is needed.
 * If the Keystore is unavailable for any reason we fall back to plain
 * private preferences rather than breaking sign-in.
 */
public final class Session {

    private static final String PREFS = "courtly_session";
    private static final String KEY_TOKEN = "token_enc";
    private static final String KEY_TOKEN_PLAIN = "token_plain";
    private static final String KEY_USER = "user_label";
    private static final String KEY_BASE_URL = "base_url";
    private static final String KEY_ALIAS = "courtly_token_key";
    private static final String ANDROID_KEYSTORE = "AndroidKeyStore";
    private static final int GCM_TAG_BITS = 128;

    private final SharedPreferences prefs;

    public Session(Context context) {
        prefs = context.getApplicationContext()
                .getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public void save(String token, String userLabel) {
        SharedPreferences.Editor editor = prefs.edit();
        String encrypted = encrypt(token);
        if (encrypted != null) {
            editor.putString(KEY_TOKEN, encrypted);
            editor.remove(KEY_TOKEN_PLAIN);
        } else {
            editor.putString(KEY_TOKEN_PLAIN, token);
            editor.remove(KEY_TOKEN);
        }
        editor.putString(KEY_USER, userLabel == null ? "" : userLabel);
        editor.apply();
    }

    /** @return the stored JWT, or null when signed out / unreadable. */
    public String token() {
        String encrypted = prefs.getString(KEY_TOKEN, null);
        if (encrypted != null) {
            String plain = decrypt(encrypted);
            if (plain != null) {
                return plain;
            }
        }
        return prefs.getString(KEY_TOKEN_PLAIN, null);
    }

    public boolean isSignedIn() {
        String token = token();
        return token != null && !token.isEmpty();
    }

    public String userLabel() {
        return prefs.getString(KEY_USER, "");
    }

    public void clear() {
        prefs.edit()
                .remove(KEY_TOKEN)
                .remove(KEY_TOKEN_PLAIN)
                .remove(KEY_USER)
                .apply();
    }

    /** Configurable API base URL; defaults to BuildConfig.API_BASE_URL. */
    public String baseUrl() {
        String saved = prefs.getString(KEY_BASE_URL, null);
        if (saved != null && !saved.trim().isEmpty()) {
            return stripTrailingSlash(saved.trim());
        }
        return stripTrailingSlash(BuildConfig.API_BASE_URL);
    }

    public void setBaseUrl(String url) {
        if (url == null || url.trim().isEmpty()) {
            prefs.edit().remove(KEY_BASE_URL).apply();
        } else {
            prefs.edit().putString(KEY_BASE_URL, stripTrailingSlash(url.trim())).apply();
        }
    }

    private static String stripTrailingSlash(String url) {
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    // --- Android Keystore AES-GCM -------------------------------------------

    private SecretKey getOrCreateKey() throws Exception {
        KeyStore keyStore = KeyStore.getInstance(ANDROID_KEYSTORE);
        keyStore.load(null);
        if (keyStore.containsAlias(KEY_ALIAS)) {
            return ((KeyStore.SecretKeyEntry) keyStore.getEntry(KEY_ALIAS, null)).getSecretKey();
        }
        KeyGenerator generator = KeyGenerator.getInstance(
                KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE);
        generator.init(new KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .build());
        return generator.generateKey();
    }

    /** @return Base64(iv || ciphertext), or null on failure. */
    private String encrypt(String plain) {
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey());
            byte[] iv = cipher.getIV();
            byte[] cipherBytes = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
            byte[] combined = new byte[iv.length + cipherBytes.length];
            System.arraycopy(iv, 0, combined, 0, iv.length);
            System.arraycopy(cipherBytes, 0, combined, iv.length, cipherBytes.length);
            // Store the IV length implicitly: GCM IVs here are 12 bytes.
            return Base64.encodeToString(combined, Base64.NO_WRAP);
        } catch (Exception e) {
            return null;
        }
    }

    private String decrypt(String encoded) {
        try {
            byte[] combined = Base64.decode(encoded, Base64.NO_WRAP);
            int ivLength = 12;
            if (combined.length <= ivLength) {
                return null;
            }
            byte[] iv = new byte[ivLength];
            System.arraycopy(combined, 0, iv, 0, ivLength);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(),
                    new GCMParameterSpec(GCM_TAG_BITS, iv));
            byte[] plain = cipher.doFinal(combined, ivLength, combined.length - ivLength);
            return new String(plain, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }
}
