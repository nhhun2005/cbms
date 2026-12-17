package vn.id.nhhun2005;

import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.appcompat.app.AlertDialog;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private boolean resumedBefore;

    @Override
    public void onResume() {
        super.onResume();
        if (resumedBefore && bridge != null) {
            bridge.triggerWindowJSEvent("cbms-resume");
        }
        resumedBefore = true;
    }

    @Override
    protected void onCreate(Bundle state) {
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (!isFinishing() && !isDestroyed()) {
                    // A terminated WebView cannot be reused. Never replay a pending write.
                    new AlertDialog.Builder(MainActivity.this)
                        .setTitle(R.string.webview_interrupted)
                        .setMessage(R.string.webview_retry_message)
                        .setPositiveButton(R.string.webview_retry, (dialog, which) -> recreate())
                        .setNegativeButton(R.string.webview_close, (dialog, which) -> finish())
                        .setCancelable(false)
                        .show();
                }
                return true;
            }
        });
        super.onCreate(state);
        if (bridge == null) return;

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                bridge.getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('cbms-back', {cancelable:true}))",
                    unhandled -> {
                        if ("true".equals(unhandled)) moveTaskToBack(true);
                    }
                );
            }
        });
    }
}
