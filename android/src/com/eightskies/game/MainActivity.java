package com.eightskies.game;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.IOException;
import java.util.*;

/** Shows the game, served from the files inside the app. Nothing is loaded from the internet. */
public class MainActivity extends Activity {
  /* a name reserved by Android for app files; a fixed https origin keeps saves and motion sensors working */
  static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
  static final Map<String, String> TYPES = new HashMap<>();
  static {
    TYPES.put("html", "text/html"); TYPES.put("js", "text/javascript"); TYPES.put("css", "text/css");
    TYPES.put("png", "image/png"); TYPES.put("woff2", "font/woff2"); TYPES.put("webmanifest", "application/manifest+json");
  }
  private WebView web;

  /* tells the page how far to keep its buttons from a camera cutout */
  static final String EDGES = "(s=>{s.setProperty('--safe-t','%.1fpx');s.setProperty('--safe-b','%.1fpx');s.setProperty('--safe-l','%.1fpx');s.setProperty('--safe-r','%.1fpx')})(document.documentElement.style)";
  static final String NO_EDGES = String.format(Locale.ROOT, EDGES, 0f, 0f, 0f, 0f);
  private String edges = NO_EDGES;
  private void tellEdges() { if (web != null) web.evaluateJavascript(edges, null); }

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    /* the game fills the whole screen, also beside a camera cutout */
    if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    web = new WebView(this);
    web.setBackgroundColor(0xff17191d);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.setOnApplyWindowInsetsListener((v, in) -> {
      if (Build.VERSION.SDK_INT >= 28) {
        DisplayCutout c = in.getDisplayCutout();
        float d = getResources().getDisplayMetrics().density;
        edges = c == null ? NO_EDGES : String.format(Locale.ROOT, EDGES, c.getSafeInsetTop() / d, c.getSafeInsetBottom() / d, c.getSafeInsetLeft() / d, c.getSafeInsetRight() / d);
        tellEdges();
      }
      return in.consumeSystemWindowInsets();
    });
    web.setWebViewClient(new WebViewClient() {
      @Override public void onPageFinished(WebView v, String url) { tellEdges(); }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        String path = r.getUrl().getPath();
        if (HOST.equals(r.getUrl().getHost()) && path != null && path.length() > 1) try {
          String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
          return new WebResourceResponse(type, type != null && type.startsWith("text") ? "utf-8" : null, getAssets().open("game" + path));
        } catch (IOException missing) { /* answered as 404 below */ }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new java.io.ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { web = null; v.destroy(); recreate(); return true; }
    });
    setContentView(web);
    goFull();
    web.loadUrl(HOME);
  }

  /* back pauses a race, then steps back through the menus, then leaves the game */
  @Override public void onBackPressed() {
    if (web == null) { finish(); return; }
    web.evaluateJavascript("(()=>{try{if(U.view=='race'){if(mode=='play'){pause();return 1}return mode=='pause'?1:0}if(U.view!='home'){goBack();return 1}}catch(e){}return 0})()",
      done -> { if (!"1".equals(done)) moveTaskToBack(true); });
  }

  @SuppressWarnings("deprecation")
  @Override public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) goFull();
  }
  /* the LAYOUT flags matter: without them Android keeps empty bars where the status and navigation bars would be */
  @SuppressWarnings("deprecation")
  private void goFull() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }
  @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
  @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
