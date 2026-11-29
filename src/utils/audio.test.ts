import test from 'node:test';
import assert from 'node:assert/strict';
import { formatSpeechText, selectPreferredVoice } from './audio';

test('selectPreferredVoice chooses standard Taiwan Mandarin female voice over male and generic voices', () => {
  const voices = [
    { name: 'Microsoft YunJhe Online (Natural) - Chinese (Taiwan)', lang: 'zh-TW', localService: false },
    { name: 'Google 國語（臺灣）', lang: 'zh-TW', localService: false },
    { name: 'Microsoft HsiaoChen Online (Natural) - Chinese (Taiwan)', lang: 'zh-TW', localService: false },
    { name: 'Microsoft WanLung Online (Natural) - Chinese (Hong Kong)', lang: 'zh-HK', localService: false },
  ];

  const picked = selectPreferredVoice(voices, 'zh-TW');
  assert.equal(picked.voice?.name, 'Microsoft HsiaoChen Online (Natural) - Chinese (Taiwan)');
  assert.equal(picked.isExplicitFemale, true);
});

test('selectPreferredVoice falls back to standard Mainland female voice if no zh-TW voice exists, avoiding male voices', () => {
  const voices = [
    { name: 'Microsoft Yunxi Online - Chinese (Mainland)', lang: 'zh-CN', localService: false },
    { name: 'Tingting', lang: 'zh-CN', localService: true },
    { name: 'Daniel', lang: 'en-GB', localService: true },
  ];

  const picked = selectPreferredVoice(voices, 'zh-TW');
  assert.equal(picked.voice?.name, 'Tingting');
  assert.equal(picked.isExplicitFemale, true);
});

test('selectPreferredVoice avoids male zh-TW voice when an alternative zh-TW voice exists', () => {
  const voices = [
    { name: 'Microsoft YunJhe Online', lang: 'zh-TW', localService: false },
    { name: 'Meijia', lang: 'zh-TW', localService: true },
  ];

  const picked = selectPreferredVoice(voices, 'zh-TW');
  assert.equal(picked.voice?.name, 'Meijia');
  assert.equal(picked.isExplicitFemale, true);
});

test('formatSpeechText replaces full-width blank underscores with natural spoken pauses', () => {
  assert.equal(
    formatSpeechText('小美＿＿＿＿地畫這幅風景畫。'),
    '小美，空缺，地畫這幅風景畫。'
  );
  assert.equal(
    formatSpeechText('請選出空缺的字，補全成語：「一心＿意」'),
    '請選出空缺的字，補全成語：「一心，某字，意」'
  );
});
