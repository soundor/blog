import { Button, Knob, Toggle } from '@soundor/components';
import { ThemeProvider } from '@soundor/components/theme';
import { RotateCcw } from '@soundor/icons/lucide';
import { Text, View, useParameter } from '@soundor/react';
import { parameters } from 'soundor:parameters';

const gain = parameters.gain;
const ink = '#262b2e';

export function App() {
  const db = useParameter(gain);
  return (
    <ThemeProvider
      theme={{ size: { knobLg: 144 }, color: { trackFill: '#386452' } }}
    >
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          backgroundColor: '#eaece4',
        }}
      >
        <Knob parameter={gain} size="lg" showLabel={false} showValue={false} />
        <View style={{ gap: 12, width: 124 }}>
          <Text style={{ color: ink, fontSize: 17 }}>Simple Gain</Text>
          <Text style={{ color: ink, fontSize: 26 }}>{db.toFixed(1)} dB</Text>
          <Button
            leading={<RotateCcw size={16} color={ink} />}
            onPress={() => gain.set(gain.info.default)}
          >
            Reset
          </Button>
          <Toggle parameter={parameters.mute} variant="switch" />
        </View>
      </View>
    </ThemeProvider>
  );
}
