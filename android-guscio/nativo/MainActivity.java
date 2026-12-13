package it.superagente.studio;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GeminiNanoPlugin.class);
        registerPlugin(MonitorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
