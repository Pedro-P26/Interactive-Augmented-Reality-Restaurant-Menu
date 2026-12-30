package pt.ieu.mesaesabor;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Locale;

// Features the WebView does not provide: saving images to the gallery and reading text aloud.
@CapacitorPlugin(name = "MenuNative")
public class MenuNativePlugin extends Plugin {

    private final Handler main = new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private PluginCall speaking;
    private int utterance = 0;

    @PluginMethod
    public void savePhoto(PluginCall call) {
        String data = call.getString("data");
        String name = call.getString("name", "");
        if (data == null || !name.matches("[a-z0-9-]+\\.png")) {
            call.reject("Fotografia inválida.");
            return;
        }
        try {
            byte[] image = Base64.decode(data, Base64.DEFAULT);
            JSObject result = new JSObject();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                saveToGallery(image, name);
                result.put("saved", true);
            } else {
                // Before Android 10 the gallery required a storage permission, so sharing is used instead.
                sharePhoto(image, name);
                result.put("saved", false);
            }
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Não foi possível guardar a fotografia.", error);
        }
    }

    private void saveToGallery(byte[] image, String name) throws IOException {
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.Images.Media.DISPLAY_NAME, name);
        values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
        values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Cantinho do Pedro");
        values.put(MediaStore.Images.Media.IS_PENDING, 1);
        Uri uri = resolver.insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), values);
        if (uri == null) throw new IOException("Galeria indisponível.");
        try {
            try (OutputStream output = resolver.openOutputStream(uri)) {
                if (output == null) throw new IOException("Galeria indisponível.");
                output.write(image);
            }
            values.clear();
            values.put(MediaStore.Images.Media.IS_PENDING, 0);
            resolver.update(uri, values, null, null);
        } catch (IOException | RuntimeException error) {
            resolver.delete(uri, null, null);
            throw error;
        }
    }

    private void sharePhoto(byte[] image, String name) throws IOException {
        File file = new File(getContext().getCacheDir(), name);
        try (FileOutputStream output = new FileOutputStream(file)) {
            output.write(image);
        }
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType("image/png");
        intent.putExtra(Intent.EXTRA_STREAM, uri);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        getActivity().startActivity(Intent.createChooser(intent, null));
    }

    @PluginMethod
    // The call only ends when the narration finishes, is stopped or fails.
    public void speak(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            finishSpeaking(null);
            speaking = call;
            if (ttsReady) {
                startSpeaking();
            } else if (tts == null) {
                tts = new TextToSpeech(getContext(), status -> main.post(() -> {
                    ttsReady = status == TextToSpeech.SUCCESS;
                    if (ttsReady) {
                        startSpeaking();
                    } else {
                        if (tts != null) tts.shutdown();
                        tts = null;
                        finishSpeaking("Leitura em voz alta indisponível.");
                    }
                }));
            }
        });
    }

    private void startSpeaking() {
        if (speaking == null) return;
        Locale locale = Locale.forLanguageTag(speaking.getString("lang", "pt-PT"));
        int available = tts.setLanguage(locale);
        if (available < TextToSpeech.LANG_AVAILABLE) {
            // If the requested variant (e.g. pt-PT) is missing, use another voice in the same language.
            available = tts.setLanguage(new Locale(locale.getLanguage()));
        }
        if (available == TextToSpeech.LANG_MISSING_DATA || available == TextToSpeech.LANG_NOT_SUPPORTED) {
            finishSpeaking("Idioma indisponível.");
            return;
        }
        String id = String.valueOf(++utterance);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {}

            @Override
            public void onDone(String utteranceId) {
                finishUtterance(utteranceId, null);
            }

            @Override
            public void onError(String utteranceId) {
                finishUtterance(utteranceId, "A leitura falhou.");
            }
        });
        if (tts.speak(speaking.getString("text", ""), TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) {
            finishSpeaking("A leitura falhou.");
        }
    }

    private void finishUtterance(String id, String error) {
        getActivity().runOnUiThread(() -> {
            if (id.equals(String.valueOf(utterance))) finishSpeaking(error);
        });
    }

    private void finishSpeaking(String error) {
        PluginCall call = speaking;
        speaking = null;
        if (call == null) return;
        if (error == null) call.resolve(); else call.reject(error);
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            utterance++;
            if (ttsReady) tts.stop();
            finishSpeaking(null);
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) tts.shutdown();
        tts = null;
        ttsReady = false;
        super.handleOnDestroy();
    }
}
