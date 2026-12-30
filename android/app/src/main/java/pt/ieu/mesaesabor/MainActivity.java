package pt.ieu.mesaesabor;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Custom plugins are registered before the bridge starts.
        registerPlugin(MenuNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
