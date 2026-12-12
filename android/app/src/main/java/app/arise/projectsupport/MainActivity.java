package app.arise.projectsupport;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.os.Build;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.net.Uri;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;

public class MainActivity extends Activity {
 private static final String BASE="https://nextgencoders05.github.io/ARISE-WEB/";
 private static final String STUDENT=BASE+"student.html";
 private static final String PROJECT="fzlyxouegneomurblgmw.supabase.co";
 private static final int CHOOSE=400;
 private WebView web;
 private ValueCallback<Uri[]> picker;
 private boolean localError;
 private boolean own(Uri u){return "https".equals(u.getScheme())&&"nextgencoders05.github.io".equals(u.getHost())&&u.getPort()==-1&&u.getPath()!=null&&u.getPath().startsWith("/ARISE-WEB/");}
 private void browser(Uri u){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(ActivityNotFoundException e){Toast.makeText(this,"No suitable app found.",Toast.LENGTH_LONG).show();}}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  FrameLayout root=new FrameLayout(this);root.setBackgroundColor(Color.rgb(16,10,28));web=new WebView(this);root.addView(web,new FrameLayout.LayoutParams(-1,-1));setContentView(root);
  if(Build.VERSION.SDK_INT>=30)root.setOnApplyWindowInsetsListener((v,in)->{android.graphics.Insets s=in.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(s.left,s.top,s.right,s.bottom);return in;});
  else root.setFitsSystemWindows(true);
  root.requestApplyInsets();
  web.setBackgroundColor(Color.rgb(16,10,28));WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);settings.setJavaScriptCanOpenWindowsAutomatically(false);settings.setUserAgentString(settings.getUserAgentString()+" AriseAndroid/1.0");CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  if(Build.VERSION.SDK_INT>=26)settings.setSafeBrowsingEnabled(true);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if(!r.isForMainFrame())return false;Uri u=r.getUrl();if(own(u)){if(u.getPath().endsWith("/staff.html")){browser(u);return true;}return false;}
    if("https".equals(u.getScheme())&&PROJECT.equals(u.getHost())&&u.getPort()==-1&&"/auth/v1/authorize".equals(u.getPath())&&"google".equals(u.getQueryParameter("provider"))&&u.getQueryParameter("code_challenge")!=null&&STUDENT.equals(u.getQueryParameter("redirect_to"))){getPreferences(MODE_PRIVATE).edit().putLong("auth_pending",System.currentTimeMillis()).apply();browser(u);return true;}
    if("https".equals(u.getScheme())||"mailto".equals(u.getScheme())||"tel".equals(u.getScheme()))browser(u);return true;}
   @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame()&&!localError){localError=true;new AlertDialog.Builder(MainActivity.this).setTitle("Connection unavailable").setMessage("Check your internet connection and try again.").setPositiveButton("Retry",(d,w)->{localError=false;web.loadUrl(BASE);}).setNegativeButton("Close",(d,w)->finish()).show();}}
   @Override public void onReceivedSslError(WebView v,SslErrorHandler h,android.net.http.SslError error){h.cancel();Toast.makeText(MainActivity.this,"Secure connection failed.",Toast.LENGTH_LONG).show();}
  });
  web.setWebChromeClient(new WebChromeClient(){@Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){if(picker!=null)picker.onReceiveValue(null);picker=cb;Intent choose=new Intent(Intent.ACTION_OPEN_DOCUMENT);choose.addCategory(Intent.CATEGORY_OPENABLE);choose.setType("*/*");choose.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/jpeg","image/png","image/webp","application/pdf"});try{startActivityForResult(choose,CHOOSE);}catch(ActivityNotFoundException ex){picker.onReceiveValue(null);picker=null;return false;}return true;}});
  if(!callback(getIntent())){if(state==null||web.restoreState(state)==null)web.loadUrl(BASE);}
 }
 private boolean callback(Intent i){Uri u=i==null?null:i.getData();if(u==null||!"arise-project".equals(u.getScheme())||!"auth".equals(u.getHost())||!"/callback".equals(u.getPath()))return false;long pending=getPreferences(MODE_PRIVATE).getLong("auth_pending",0);String code=u.getQueryParameter("code");if(pending<=0||System.currentTimeMillis()-pending>900000||code==null||code.length()>2048){Toast.makeText(this,"Please start Google sign-in again.",Toast.LENGTH_LONG).show();return false;}getPreferences(MODE_PRIVATE).edit().remove("auth_pending").apply();web.loadUrl(Uri.parse(STUDENT).buildUpon().appendQueryParameter("code",code).build().toString());return true;}
 @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);callback(i);}
 @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);if(req==CHOOSE&&picker!=null){Uri u=result==RESULT_OK&&data!=null?data.getData():null;picker.onReceiveValue(u==null?null:new Uri[]{u});picker=null;}}
 @Override protected void onSaveInstanceState(Bundle out){web.saveState(out);super.onSaveInstanceState(out);}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(picker!=null){picker.onReceiveValue(null);picker=null;}web.destroy();super.onDestroy();}
}
