package app.velvetreels;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;

/** Shows the game. Its files are packed inside the app, so it works with no internet. */
public class MainActivity extends Activity {
    // A name Google reserves for files packed inside an app. Nothing is ever fetched from it.
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK_FILE = 1;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private boolean pageReady;
    private Uri answer;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        final FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xff1b0a4a);
        web = new WebView(this);
        web.setBackgroundColor(0xff1b0a4a);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        // Keep the game clear of the status bar, the camera hole and the navigation bar.
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
                return in.consumeSystemWindowInsets();
            }
        });
        setContentView(root);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.addJavascriptInterface(new Bridge(), "VelvetApp");
        web.setWebViewClient(new Files());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = done;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("text/*");
                try {
                    startActivityForResult(i, PICK_FILE);
                } catch (RuntimeException e) {
                    picking = null;
                    return false;
                }
                return true;
            }
        });
        web.loadUrl("https://" + HOST + "/index.html");
        takeAnswer(getIntent());
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        takeAnswer(i);
    }

    /** Google sign-in happens in the browser. This is its answer coming back. */
    private void takeAnswer(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u == null || !"velvetreels".equals(u.getScheme())) return;
        i.setData(null);
        // Only an answer to the sign-in this app started itself counts, and only once.
        String want = getPreferences(MODE_PRIVATE).getString("signin", null);
        if (want == null || !want.equals(u.getQueryParameter("s"))) return;
        getPreferences(MODE_PRIVATE).edit().remove("signin").apply();
        answer = u;
        passAnswer();
    }

    private void passAnswer() {
        if (!pageReady || answer == null) return;
        String id = token(answer.getQueryParameter("i"));
        String access = token(answer.getQueryParameter("a"));
        answer = null;
        web.evaluateJavascript("window.velvetSignedIn&&velvetSignedIn('" + id + "','" + access + "')", null);
    }

    private static String token(String t) {
        return t != null && t.matches("[A-Za-z0-9._~+/=-]{1,8000}") ? t : "";
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request != PICK_FILE || picking == null) return;
        picking.onReceiveValue(result == RESULT_OK && data != null && data.getData() != null ? new Uri[] {data.getData()} : null);
        picking = null;
    }

    /** Back closes a window or goes to the lobby first, and leaves the game only from the lobby. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.velvetBack&&velvetBack())", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** What the page may ask the app. */
    private class Bridge {
        @JavascriptInterface
        public int build() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            } catch (Exception e) {
                return 0;
            }
        }

        /** The GitHub project to look at for updates, such as "name/velvet-reels". Empty means never look. */
        @JavascriptInterface
        public String repo() {
            return Config.REPO;
        }

        /** Google does not allow signing in inside an app's own window, so this opens the game's page in the browser. */
        @JavascriptInterface
        public void signIn() {
            if (Config.REPO.isEmpty()) return;
            String abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
            SecureRandom r = new SecureRandom();
            StringBuilder b = new StringBuilder();
            for (int i = 0; i < 40; i++) b.append(abc.charAt(r.nextInt(abc.length())));
            getPreferences(MODE_PRIVATE).edit().putString("signin", b.toString()).commit();
            String[] p = Config.REPO.split("/");
            String home = p[0].toLowerCase(java.util.Locale.ROOT) + ".github.io";
            open("https://" + home + "/" + (p[1].equalsIgnoreCase(home) ? "" : p[1] + "/") + "signin.html#s=" + b);
        }

        /** The page is ready to hear the sign-in answer. */
        @JavascriptInterface
        public void ready() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pageReady = true;
                    passAnswer();
                }
            });
        }

        /** Opens the download page of an update, and no other address. */
        @JavascriptInterface
        public void update(String url) {
            if (Config.REPO.isEmpty() || url == null || !url.startsWith("https://github.com/" + Config.REPO + "/releases/")) return;
            open(url);
        }

        private void open(String url) {
            final Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        startActivity(i);
                    } catch (RuntimeException e) {
                        // No browser on this device: stay in the game.
                    }
                }
            });
        }
    }

    /** Answers the page's requests from the files packed in the app. */
    private class Files extends WebViewClient {
        private final Map<String, String> types = new HashMap<String, String>();

        Files() {
            types.put("html", "text/html");
            types.put("js", "text/javascript");
            types.put("css", "text/css");
            types.put("webp", "image/webp");
            types.put("png", "image/png");
            types.put("woff2", "font/woff2");
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath() == null || u.getPath().length() < 2 ? "index.html" : u.getPath().substring(1);
            String type = types.get(path.substring(path.lastIndexOf('.') + 1));
            try {
                if (type == null || path.contains("..")) throw new IOException(path);
                return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open("www/" + path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
            }
        }

        // Overrides the Android 7+ method. No @Override, because the library this is built against is older.
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }
    }
}
