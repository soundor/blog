// The plugin's UI: a React app. Edit it and save: `soundor dev` reloads the
// view with your changes.

import { Button, Knob, SegmentedControl } from '@soundor/components';
import { ThemeProvider } from '@soundor/components/theme';
import {
  ArrowCounterClockwise,
  WaveSine,
  WaveSquare,
  WaveTriangle,
} from '@soundor/icons/phosphor';
import { StyleSheet, Text, View, useParameter } from '@soundor/react';
import { parameters } from 'soundor:parameters';

import { colors, theme } from '../ui/theme';
import { VolumeDial } from './volume-dial';

const shapes = { sine: WaveSine, triangle: WaveTriangle, square: WaveSquare };

/** Puts every control back to where a new instance starts. */
function resetAll() {
  parameters.rate.set(parameters.rate.info.default);
  parameters.depth.set(parameters.depth.info.default);
  parameters.mix.set(parameters.mix.info.default);
  parameters.waveform.set(parameters.waveform.info.default);
}

export function App() {
  const Shape = shapes[useParameter(parameters.waveform)];
  return (
    <ThemeProvider theme={theme}>
      <View style={styles.root}>
        <VolumeDial size={328} />
        <View style={styles.side}>
          <View style={styles.header}>
            <View style={styles.titles}>
              <Text style={styles.title}>Simple Tremolo</Text>
              <Text style={styles.caption}>
                Each petal is one cycle of the volume. The dot follows the
                sound: the farther out, the louder.
              </Text>
            </View>
            <Button
              variant="ghost"
              size="sm"
              leading={
                <ArrowCounterClockwise size={14} color={colors.secondary} />
              }
              onPress={resetAll}
            >
              Reset
            </Button>
          </View>
          <View style={styles.shape}>
            <Shape size={22} color={colors.ember} />
            <View style={styles.selector}>
              <SegmentedControl parameter={parameters.waveform} fill />
            </View>
          </View>
          <View style={styles.knobs}>
            <Knob parameter={parameters.rate} size="lg" />
            <Knob parameter={parameters.depth} />
            <Knob parameter={parameters.mix} />
          </View>
        </View>
      </View>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    padding: 16,
    backgroundColor: colors.background,
  },
  side: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  titles: { flex: 1, gap: 6 },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: -0.4,
  },
  caption: { color: colors.secondary, fontSize: 11, lineHeight: 15 },
  shape: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  selector: { flex: 1 },
  knobs: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
});
