import React from 'react';
import { View, StyleSheet } from 'react-native';
import WebView from 'react-native-webview';

// Exact CSS port of the spinner — box-shadow inset requires a real browser engine.
// Colors adapted to app palette:
//   #fff      → #F2E6C2 (cream)
//   #ad5fff   → #F2B263 (gold)
//   #471eec   → #731425 (blood red)
//   #d60a47   → #F2B263 (gold)
//   #311e80   → #2D4459 (dark teal)

const HTML = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    width: 180px; height: 180px;
    background: transparent;
    overflow: hidden;
  }
  .loader-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 180px;
    height: 180px;
    font-family: -apple-system, sans-serif;
    font-size: 19px;
    font-weight: 300;
    color: #F2E6C2;
    border-radius: 50%;
    background-color: transparent;
    user-select: none;
  }
  .loader {
    position: absolute;
    top: 0; left: 0;
    width: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 50%;
    background-color: transparent;
    animation: loader-rotate 2s linear infinite;
    z-index: 0;
  }
  @keyframes loader-rotate {
    0% {
      transform: rotate(90deg);
      box-shadow:
        0 10px 20px 0 #F2E6C2 inset,
        0 20px 30px 0 #F2B263 inset,
        0 60px 60px 0 #731425 inset;
    }
    50% {
      transform: rotate(270deg);
      box-shadow:
        0 10px 20px 0 #F2E6C2 inset,
        0 20px 10px 0 #F2B263 inset,
        0 40px 60px 0 #2D4459 inset;
    }
    100% {
      transform: rotate(450deg);
      box-shadow:
        0 10px 20px 0 #F2E6C2 inset,
        0 20px 30px 0 #F2B263 inset,
        0 60px 60px 0 #731425 inset;
    }
  }
  .loader-letter {
    display: inline-block;
    opacity: 0.4;
    animation: loader-letter-anim 2s infinite;
    z-index: 1;
  }
  .loader-letter:nth-child(1)  { animation-delay: 0s; }
  .loader-letter:nth-child(2)  { animation-delay: 0.1s; }
  .loader-letter:nth-child(3)  { animation-delay: 0.2s; }
  .loader-letter:nth-child(4)  { animation-delay: 0.3s; }
  .loader-letter:nth-child(5)  { animation-delay: 0.4s; }
  .loader-letter:nth-child(6)  { animation-delay: 0.5s; }
  .loader-letter:nth-child(7)  { animation-delay: 0.6s; }
  .loader-letter:nth-child(8)  { animation-delay: 0.7s; }
  .loader-letter:nth-child(9)  { animation-delay: 0.8s; }
  .loader-letter:nth-child(10) { animation-delay: 0.9s; }
  @keyframes loader-letter-anim {
    0%, 100% { opacity: 0.4; transform: translateY(0); }
    20%       { opacity: 1;   transform: scale(1.15); }
    40%       { opacity: 0.7; transform: translateY(0); }
  }
</style>
</head>
<body>
<div class="loader-wrapper">
  <span class="loader-letter">A</span>
  <span class="loader-letter">n</span>
  <span class="loader-letter">a</span>
  <span class="loader-letter">l</span>
  <span class="loader-letter">i</span>
  <span class="loader-letter">z</span>
  <span class="loader-letter">a</span>
  <span class="loader-letter">n</span>
  <span class="loader-letter">d</span>
  <span class="loader-letter">o</span>
  <div class="loader"></div>
</div>
</body>
</html>`;

export function AnalyzingLoader() {
  return (
    <View style={styles.wrapper}>
      <WebView
        source={{ html: HTML }}
        style={styles.webview}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        backgroundColor="transparent"
        originWhitelist={['*']}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 180,
    height: 180,
  },
  webview: {
    width: 180,
    height: 180,
    backgroundColor: 'transparent',
  },
});
