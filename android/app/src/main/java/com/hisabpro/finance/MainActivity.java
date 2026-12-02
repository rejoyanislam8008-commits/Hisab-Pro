package com.hisabpro.finance;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Small offline Android wrapper for the same website shipped on GitHub Pages. */
public class MainActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/app/index.html";
    private static final String APP_PREFIX = "https://appassets.androidplatform.net/app/";
    private static final int OPEN_JSON_REQUEST = 1101;
    private static final int SAVE_JSON_REQUEST = 1102;

    private WebView webView;
    private android.webkit.ValueCallback<Uri[]> pendingFileChooser;
    private String pendingBackup;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(3, 22, 28));
        getWindow().setNavigationBarColor(Color.rgb(3, 22, 28));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(3, 22, 28));
        setContentView(webView);

        // Android 15 enforces edge-to-edge: keep the UI below system bars.
        if (Build.VERSION.SDK_INT >= 35) {
            webView.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/app/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request.getUrl().toString().startsWith(APP_PREFIX)) {
                    return loader.shouldInterceptRequest(request.getUrl());
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url.toString().startsWith(APP_PREFIX)) return false;
                // Do not load external pages in the trusted WebView.
                if ("https".equals(url.getScheme()) || "http".equals(url.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                    catch (ActivityNotFoundException ignored) { /* No browser available */ }
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view,
                    android.webkit.ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (pendingFileChooser != null) pendingFileChooser.onReceiveValue(null);
                pendingFileChooser = callback;
                try {
                    Intent intent = params.createIntent();
                    startActivityForResult(intent, OPEN_JSON_REQUEST);
                    return true;
                } catch (ActivityNotFoundException e) {
                    pendingFileChooser = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "ফাইল নির্বাচন করা যাচ্ছে না", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        // This interface is only reachable from bundled app pages, not remote sites.
        webView.addJavascriptInterface(new NativeBackup(), "HisabProNative");
        webView.loadUrl(HOME);
    }

    private class NativeBackup {
        @JavascriptInterface
        public void saveBackup(String json, String filename) {
            if (json == null || json.length() > 10_000_000) return;
            String safeName = filename != null && filename.matches("[A-Za-z0-9_.-]{1,90}\\.json")
                    ? filename : "hisab-pro-backup.json";
            runOnUiThread(() -> {
                pendingBackup = json;
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                save.addCategory(Intent.CATEGORY_OPENABLE);
                save.setType("application/json");
                save.putExtra(Intent.EXTRA_TITLE, safeName);
                try { startActivityForResult(save, SAVE_JSON_REQUEST); }
                catch (ActivityNotFoundException e) {
                    pendingBackup = null;
                    Toast.makeText(MainActivity.this, "ফাইল সংরক্ষণ করা যাচ্ছে না", Toast.LENGTH_LONG).show();
                }
            });
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == OPEN_JSON_REQUEST && pendingFileChooser != null) {
            pendingFileChooser.onReceiveValue(
                    WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            pendingFileChooser = null;
        }
        if (requestCode == SAVE_JSON_REQUEST) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingBackup != null) {
                try (OutputStream stream = getContentResolver().openOutputStream(data.getData())) {
                    if (stream == null) throw new IOException("Cannot open output file");
                    stream.write(pendingBackup.getBytes(StandardCharsets.UTF_8));
                    Toast.makeText(this, "ব্যাকআপ সেভ হয়েছে", Toast.LENGTH_LONG).show();
                } catch (IOException e) {
                    Toast.makeText(this, "ব্যাকআপ সেভ হয়নি", Toast.LENGTH_LONG).show();
                }
            }
            pendingBackup = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (pendingFileChooser != null) pendingFileChooser.onReceiveValue(null);
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
