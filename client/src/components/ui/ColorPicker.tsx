import React, { useState, useRef } from "react";
import {
  View,
  PanResponder,
  LayoutChangeEvent,
  Pressable,
  useColorScheme,
} from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import { ChevronRight, Palette } from "lucide-react-native";
import Text from "./Text";
import Popup from "./Popup";

function hsvToHex(h: number, s: number, v: number) {
  let r = 0,
    g = 0,
    b = 0;
  if (s === 0) {
    r = g = b = Math.round(v * 255);
  } else {
    const i = Math.floor((h / 60) % 6);
    const f = h / 60 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    switch (i) {
      case 0:
        r = v;
        g = t;
        b = p;
        break;
      case 1:
        r = q;
        g = v;
        b = p;
        break;
      case 2:
        r = p;
        g = v;
        b = t;
        break;
      case 3:
        r = p;
        g = q;
        b = v;
        break;
      case 4:
        r = t;
        g = p;
        b = v;
        break;
      case 5:
        r = v;
        g = p;
        b = q;
        break;
    }
  }
  const toHex = (n: number) => {
    const hex = Math.round(n * 255).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

interface ColorPickerProps {
  color: string;
  onSelect: (hex: string) => void;
}

export default function ColorPicker({ color, onSelect }: ColorPickerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [tempColor, setTempColor] = useState(color);

  const [hue, setHue] = useState(240);
  const [saturation, setSaturation] = useState(0.7);
  const [brightness, setBrightness] = useState(0.9);

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [sliderWidth, setSliderWidth] = useState(0);

  const canvasSizeRef = useRef({ width: 0, height: 0 });
  const sliderWidthRef = useRef(0);

  const currentHex = hsvToHex(hue, saturation, brightness);

  const canvasPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) =>
        handleCanvasTouch(e.nativeEvent.locationX, e.nativeEvent.locationY),
      onPanResponderMove: (e) =>
        handleCanvasTouch(e.nativeEvent.locationX, e.nativeEvent.locationY),
    }),
  ).current;

  const handleCanvasTouch = (x: number, y: number) => {
    const { width, height } = canvasSizeRef.current;
    if (!width || !height) return;
    const s = Math.max(0, Math.min(1, x / width));
    const v = 1 - Math.max(0, Math.min(1, y / height));
    setSaturation(s);
    setBrightness(v);
    setTempColor(hsvToHex(hue, s, v));
  };

  const huePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => handleHueTouch(e.nativeEvent.locationX),
      onPanResponderMove: (e) => handleHueTouch(e.nativeEvent.locationX),
    }),
  ).current;

  const handleHueTouch = (x: number) => {
    const w = sliderWidthRef.current;
    if (!w) return;
    const h = Math.max(0, Math.min(360, (x / w) * 360));
    setHue(h);
    setTempColor(hsvToHex(h, saturation, brightness));
  };
  const theme = useColorScheme();
  const chevronColor = theme == "dark" ? "#9ca3af" : "#6b7280";
  return (
    <>
      {/* Trigger Row (matches Group style perfectly) */}
      <Pressable
        onPress={() => {
          setTempColor(color); // Reset to current on open
          setIsVisible(true);
        }}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <View
            className="w-5 h-5 rounded-full border border-border"
            style={{ backgroundColor: color }}
          />
          <Text className="text-text-primary text-body">Color</Text>
        </View>
        <ChevronRight size={20} color={chevronColor} />
      </Pressable>

      {/* The Popup */}
      <Popup
        visible={isVisible}
        onClose={() => setIsVisible(false)}
        title="Choose Color"
        icon={Palette}
      >
        <View className="gap-6 pt-2">
          {/* Preview Header */}
          <View className="flex-row items-center gap-4">
            <View
              className="w-12 h-12 rounded-xl border border-border"
              style={{ backgroundColor: tempColor }}
            />
            <View>
              <Text weight="bold" className="text-body text-text-primary">
                Preview
              </Text>
              <Text className="text-text-secondary">{tempColor}</Text>
            </View>
          </View>

          {/* Canvas */}
          <View
            className="w-full h-48 rounded-xl overflow-hidden"
            {...canvasPanResponder.panHandlers}
            onLayout={(e: LayoutChangeEvent) => {
              canvasSizeRef.current = e.nativeEvent.layout;
              setCanvasSize(e.nativeEvent.layout);
            }}
          >
            <Svg width="100%" height="100%" pointerEvents="none">
              <Defs>
                <LinearGradient id="gradWhite" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#FFFFFF" />
                  <Stop offset="1" stopColor={`hsl(${hue}, 100%, 50%)`} />
                </LinearGradient>
                <LinearGradient id="gradBlack" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#000000" stopOpacity="0" />
                  <Stop offset="1" stopColor="#000000" stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#gradWhite)" />
              <Rect width="100%" height="100%" fill="url(#gradBlack)" />
            </Svg>
            <View
              pointerEvents="none"
              className="absolute w-6 h-6 rounded-full border-2 border-white"
              style={{
                left: saturation * canvasSize.width - 12,
                top: (1 - brightness) * canvasSize.height - 12,
                backgroundColor: tempColor,
                shadowColor: "#000",
                shadowOpacity: 0.4,
                shadowRadius: 4,
                elevation: 5,
              }}
            />
          </View>

          {/* Hue Slider */}
          <View
            className="w-full h-8 rounded-full overflow-hidden border border-border"
            {...huePanResponder.panHandlers}
            onLayout={(e: LayoutChangeEvent) => {
              sliderWidthRef.current = e.nativeEvent.layout.width;
              setSliderWidth(e.nativeEvent.layout.width);
            }}
          >
            <Svg width="100%" height="100%" pointerEvents="none">
              <Defs>
                <LinearGradient id="gradHue" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#FF0000" />
                  <Stop offset="0.16" stopColor="#FFFF00" />
                  <Stop offset="0.33" stopColor="#00FF00" />
                  <Stop offset="0.5" stopColor="#00FFFF" />
                  <Stop offset="0.66" stopColor="#0000FF" />
                  <Stop offset="0.83" stopColor="#FF00FF" />
                  <Stop offset="1" stopColor="#FF0000" />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#gradHue)" />
            </Svg>
            <View
              pointerEvents="none"
              className="absolute w-7 h-7 rounded-full border-4 border-white"
              style={{
                left: (hue / 360) * sliderWidth - 14,
                top: 2,
                backgroundColor: `hsl(${hue}, 100%, 50%)`,
                shadowColor: "#000",
                shadowOpacity: 0.4,
                shadowRadius: 4,
                elevation: 5,
              }}
            />
          </View>

          {/* Action Buttons */}
          <View className="flex-row gap-3 mt-2">
            <Pressable
              onPress={() => setIsVisible(false)}
              className="flex-1 py-3 rounded-xl bg-surface border border-border items-center active:opacity-60"
            >
              <Text className="text-text-primary font-semibold">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onSelect(tempColor);
                setIsVisible(false);
              }}
              className="flex-1 py-3 rounded-xl bg-accent items-center active:opacity-80"
            >
              <Text className="text-white font-semibold">Select</Text>
            </Pressable>
          </View>
        </View>
      </Popup>
    </>
  );
}
