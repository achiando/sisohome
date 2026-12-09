# DIY scraped catalog conversion report

Generated: 2026-12-08T07:01:46.009Z
Converter: `src/convert-scraped.ts`

## Pipeline

| Stage | Count |
| --- | --- |
| Raw rows | 8538 (PE 4945 · NR 2190 · KT 688 · UT 715) |
| Skipped (empty title) | 0 |
| Skipped (empty slug) | 0 |
| Curated overlaps removed | 33 |
| Slug duplicates removed | 208 |
| **Final rows** | **8297** |

## Categories

| Category | PE | NR | KT | UT | Total | Explicit | Keyword | Fallback |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| starter-kits | 68 | 7 | 5 | 51 | 131 | 120 | 11 | 0 |
| electronics-components | 650 | 677 | 49 | 43 | 1419 | 752 | 594 | 73 |
| semiconductors | 385 | 196 | 66 | 281 | 928 | 664 | 264 | 0 |
| switches-connectors | 190 | 78 | 44 | 40 | 352 | 269 | 83 | 0 |
| sensors | 441 | 147 | 94 | 4 | 686 | 505 | 181 | 0 |
| modules-boards | 307 | 93 | 87 | 0 | 487 | 382 | 105 | 0 |
| wireless-iot | 195 | 114 | 37 | 62 | 408 | 342 | 66 | 0 |
| prototyping | 45 | 49 | 22 | 2 | 118 | 76 | 42 | 0 |
| electrical | 63 | 48 | 6 | 27 | 144 | 89 | 55 | 0 |
| tools-workshop | 266 | 173 | 47 | 72 | 558 | 526 | 32 | 0 |
| enclosures-hardware | 77 | 56 | 7 | 0 | 140 | 119 | 21 | 0 |
| robotics-automation | 333 | 100 | 42 | 1 | 476 | 311 | 165 | 0 |
| power-energy | 448 | 181 | 117 | 23 | 769 | 582 | 187 | 0 |
| audio-display | 108 | 84 | 28 | 91 | 311 | 218 | 93 | 0 |
| 3d-printing-cnc | 228 | 13 | 0 | 0 | 241 | 208 | 33 | 0 |
| lab-trainers | 1123 | 6 | 0 | 0 | 1129 | 586 | 543 | 0 |

Totals by method: explicit 5749 · keyword 2475 · fallback 73

### Method by source

| Source | Explicit | Keyword | Fallback |
| --- | --- | --- | --- |
| PE | 2711 | 2193 | 23 |
| NR | 1909 | 96 | 17 |
| KT | 500 | 136 | 15 |
| UT | 629 | 50 | 18 |

## Curated overlaps removed (33)

- `jsn-sr04t-waterproof-ultrasonic-sensor` — PE#247 (JSN-SR04T Waterproof Ultrasonic Sensor) [name match]
- `soldering-iron-stand` — PE#14 (Soldering Iron Stand)
- `dht11-temp-humidity-sensor` — PE#110 (DHT11 Temp & Humidity Sensor)
- `raspberry-pi-pico-2` — PE#2483 (Raspberry Pi Pico 2)
- `keypad-4x4-membrane` — PE#155 (Keypad 4X4 Membrane)
- `dht11-temperature-humidity-sensor` — PE#394 (DHT11 Temperature & Humidity Sensor) [name match]
- `raspberry-pi-pico-w` — PE#3993 (Raspberry Pi Pico W)
- `hc-sr501-pir-motion-sensor` — PE#122 (HC-SR501 PIR Motion sensor) [name match]
- `dht11-temperature-humidity-sensor` — NR#30 (DHT11 Temperature & Humidity Sensor) [name match]
- `tb6600-stepper-motor-driver` — NR#3392 (TB6600 Stepper Motor Driver) [name match]
- `gps-active-antenna` — NR#133 (GPS Active Antenna)
- `ina219-current-sensor-module` — NR#3861 (INA219 Current Sensor Module) [name match]
- `jsn-sr04t-waterproof-ultrasonic-sensor` — NR#2137 (JSN-SR04T Waterproof Ultrasonic Sensor) [name match]
- `raspberry-pi-pico` — NR#3449 (Raspberry Pi Pico)
- `keypad-4x4-membrane` — NR#1952 (Keypad 4X4 Membrane)
- `hc-sr04-ultrasonic-sensor` — NR#7 (HC-SR04 Ultrasonic Sensor)
- `mq135-air-quality-sensor` — NR#3154 (MQ135 Air Quality Sensor)
- `ds3231-rtc-module` — NR#1879 (DS3231 RTC Module)
- `pn532-nfc-rfid-module` — NR#3736 (PN532 NFC RFID Module) [name match]
- `ads1115-16-bit-adc-module` — NR#3267 (ADS1115 16 bit ADC Module) [name match]
- `raspberry-pi-pico-w` — NR#3793 (Raspberry Pi Pico W)
- `push-pull-solenoid-12v` — NR#1306 (Push-pull solenoid 12V)
- `acs712-5a-current-sensor-module` — KT#7587742842951 (ACS712 5A Current Sensor Module) [name match]
- `ky-040-rotary-encoder-module` — KT#7576273616967 (KY-040 Rotary Encoder Module) [name match]
- `adxl345-accelerometer` — KT#7574434676807 (ADXL345 Accelerometer)
- `dht22-am2302-temperature-humidity-sensor` — KT#7573610463303 (DHT22 AM2302 Temperature Humidity Sensor) [name match]
- `dht11-temperature-humidity-sensor` — KT#7573581070407 (DHT11 Temperature Humidity sensor) [name match]
- `acs712-30a-current-sensor-module` — KT#7566924808263 (ACS712 30A CURRENT SENSOR MODULE) [name match]
- `desoldering-pump` — UT#3477 (Desoldering pump)
- `hc-sr04-ultrasonic-sensor` — UT#4906 (HC SR04 Ultrasonic sensor)
- `mq135-air-quality-sensor` — UT#9989 (MQ135 Air Quality Sensor)
- `pir-motion-sensor` — UT#4664 (PIR motion sensor)
- `soldering-flux-paste` — UT#7482 (Soldering flux paste)

## Slug duplicates removed (208)

- `rfid-key-tag-125khz`: dropped NR#137 kept PE#365
- `cjmcu-103-rotation-angle-sensor-module`: dropped KT#7577036259399 kept PE#2295
- `1-3-inch-tft-ips-display-module-st7789-spi-240x240`: dropped NR#3352 kept PE#5444
- `pzem-004t-ac-electric-energy-metering-monitor`: dropped KT#7577555861575 kept PE#2077
- `serial-i2c-lcd-display-adapter`: dropped NR#166 kept PE#582
- `60w-220v-soldering-iron-adjustable-temperature`: dropped KT#7578068877383 kept PE#2117
- `arduino-mega-2560-pro-mini-board`: dropped NR#3360 kept PE#2210
- `mcp3008-8-channel-10-bit-adc-with-spi-interface`: dropped NR#1512 kept PE#5168
- `mq-7-carbon-monoxide-gas-sensor`: dropped NR#833 kept PE#115
- `rj45-8p8c-female-pcb-jack-ethernet-network-connector`: dropped NR#3090 kept PE#5037
- `mq-8-hydrogen-gas-sensor`: dropped PE#321 kept PE#5565
- `74ls151-8-to-1-line-selector-multiplexer-ic`: dropped NR#3621 kept PE#1137
- `transistor-si2301-sot-23`: dropped PE#4885 kept PE#4884
- `usb-8ch-24mhz-logic-analyzer`: dropped KT#7577591218247 kept PE#715
- `arduino-pro-mini-3-3v-8mhz`: dropped NR#2965 kept PE#2168
- `tcrt5000l-ir-infrared-reflective-sensor`: dropped NR#746 kept PE#1354
- `lithium-ion-battery-pack-3-7v-4400mah`: dropped NR#2822 kept PE#2146
- `lithium-ion-cylindrical-battery-3-7v-18650-cell-2500mah-10c`: dropped NR#3900 kept PE#1458
- `tfmini-plus-tof-lidar-range-finder`: dropped NR#3215 kept PE#2216
- `brass-liquid-solenoid-valve-12v-3-4`: dropped NR#2564 kept PE#885
- `max30102-pulse-oximeter-heart-rate-module`: dropped NR#3200 kept PE#1359
- `atten-st-2080d-soldering-iron-80w`: dropped NR#3034 kept PE#2082
- `heat-sink-black-anodized-to-220`: dropped NR#1523 kept PE#1475
- `2gt-timing-belt-pulley-20-t-bore-5mm-aluminium`: dropped PE#1868 kept PE#2400
- `24-pin-dip-ic-socket`: dropped NR#339 kept PE#4156
- `arduino-mega-2560-r3`: dropped UT#6688 kept PE#37
- `header-pin-male-straight-double-row-breakaway`: dropped NR#107 kept PE#1887
- `arduino-nano-rp2040-connect`: dropped NR#3872 kept PE#3976
- `arduino-usb-host-shield-2-0`: dropped NR#1977 kept PE#184
- `16-pin-dip-ic-socket`: dropped NR#286 kept PE#4151
- `analog-turbidity-sensor-for-arduino`: dropped NR#2230 kept PE#372
- `wireless-keyboard-and-mouse-combo`: dropped NR#1769 kept PE#2269
- `raspberry-pi-poe-hat-expansion-board`: dropped PE#2454 kept PE#4224
- `syb-500-combined-breadboard`: dropped KT#7578012024903 kept PE#1992
- `enc28j60-ethernet-lan-network-module`: dropped KT#7577571360839 kept PE#196
- `raspberry-pi-zero-case`: dropped NR#2770 kept PE#1059
- `heat-shrinkable-tubing-3mm-1-meter`: dropped NR#3591 kept PE#2420
- `sensor-kit-for-arduino-raspberry-pi-45-in-1`: dropped NR#3015 kept PE#2169
- `100k-ohm-3296w-trimmer-potentiometer`: dropped NR#2641 kept PE#421
- `slide-switch-spdt-3-pin`: dropped NR#3004 kept PE#1741
- `lifepo4-26650-3-2v-3200mah-battery`: dropped NR#3477 kept PE#1115
- `lifepo4-3-2v-4500mah-ifr26650-battery`: dropped NR#3966 kept PE#5052
- `soil-moisture-sensor`: dropped NR#836 kept PE#152
- `lifepo4-3-2v-6500mah-ifr32700-battery-flat-top`: dropped NR#3967 kept PE#2178
- `l298n-full-bridge-motor-driver`: dropped NR#814 kept PE#1302
- `st-link-v2-mini-simulator-programmer`: dropped KT#7566269284423 kept PE#1714
- `uln2803-darlington-driver-8-channel`: dropped NR#907 kept PE#789
- `cr2025-3v-150mah-lithium-button-cell`: dropped NR#3875 kept PE#5084
- `1602-blue-lcd-display-module`: dropped UT#4677 kept PE#1040
- `raspberry-pi-4b-8gb-ram`: dropped NR#3262 kept PE#2259
- `18-awg-stranded-hook-up-wire-black-1-metre`: dropped NR#3499 kept PE#3983
- `tcs230-color-recognition-sensor`: dropped KT#7576011538503 kept PE#121
- `brass-sponge-soldering-iron-cleaner`: dropped NR#2705 kept PE#2291
- `lm358n-low-power-dual-op-amp-ic`: dropped NR#80 kept PE#1383
- `sandisk-ultra-16gb-microsd-card`: dropped NR#867 kept PE#2017
- `buzzer-piezoelectric-active`: dropped NR#1102 kept PE#453
- `rain-water-level-height-sensor`: dropped KT#7575425843271 kept PE#988
- `raspberry-pi-4b-4gb-ram`: dropped NR#3098 kept PE#292
- `rubber-wheels-65x26mm-2-pack-pack-of-2`: dropped NR#2503 kept PE#920
- `ttp224-4-way-keypad-capacitive-touch-switch`: dropped KT#7575953145927 kept PE#5487
- `atten-st-60-soldering-station`: dropped NR#3035 kept PE#2083
- `attiny85-digispark-development-board`: dropped KT#7565751451719 kept PE#1047
- `10k-ohm-ntc-thermistor-5mm`: dropped NR#99 kept PE#957
- `lithium-ion-battery-pack-3-7v-6600mah`: dropped NR#2821 kept PE#2147
- `5v-8-channel-relay-module`: dropped UT#4731 kept PE#21
- `water-level-sensor-float-switch`: dropped NR#1399 kept PE#252
- `water-level-sensor-float-switch`: dropped KT#7575418798151 kept PE#252
- `5v-photoelectric-resistor-relay-module`: dropped UT#4662 kept PE#2628
- `coin-battery-holder-cr2025-cr2032`: dropped NR#101 kept PE#435
- `miniature-solar-cell-bpw34-photodiode`: dropped NR#1248 kept PE#522
- `relay-9v-dc-spdt-power-relay`: dropped NR#1327 kept PE#1159
- `copper-clad-board-single-sided-10x15-1-6mm`: dropped NR#292 kept PE#456
- `rfm69hcw-wireless-transceiver-868mhz`: dropped NR#3169 kept PE#2300
- `esp8266-adapter-plate`: dropped NR#2955 kept PE#1983
- `solar-power-manager-for-9v-12v-18v-solar-panel`: dropped NR#2928 kept PE#1143
- `argon-one-raspberry-pi-4b-case`: dropped NR#3251 kept PE#2115
- `relay-24v-dc-spdt-power-relay`: dropped NR#2207 kept PE#2377
- `keypad-4-x-5-membrane`: dropped NR#2735 kept PE#156
- `uln2003-npn-darlington-ic`: dropped NR#285 kept PE#1328
- `uln2003-stepper-motor-driver-board`: dropped PE#5398 kept PE#980
- `uln2003-stepper-motor-driver-board`: dropped KT#7576698355783 kept PE#980
- `atmel-avrisp-stk500-usb-isp-programmer`: dropped NR#2172 kept PE#188
- `500k-ohm-3296w-trimmer-potentiometer`: dropped NR#2642 kept PE#4227
- `74ls11-triple-3-input-and-gate`: dropped NR#1044 kept PE#5081
- `1k-ohm-3296w-trimmer-potentiometer`: dropped NR#2640 kept PE#4219
- `round-slow-blow-fuse-t4a-4a-250v`: dropped NR#3544 kept PE#5166
- `1-8s-lipo-digital-battery-voltage-tester`: dropped NR#1486 kept PE#225
- `esp-12f-wifi-module-esp8266-4mb`: dropped NR#3226 kept PE#1292
- `ardupilot-apm-2-8-flight-controller-board`: dropped NR#2124 kept PE#537
- `atten-cs-08b-tin-slag-box`: dropped NR#3599 kept PE#2085
- `20-awg-stranded-hook-up-wire-black-1-metre`: dropped NR#3067 kept PE#2519
- `tcrt5000-infrared-line-tracking-module`: dropped NR#3538 kept PE#1720
- `18-pin-dip-ic-socket`: dropped NR#337 kept PE#4152
- `lm741-dual-general-purpose-op-amp`: dropped NR#1034 kept PE#779
- `40-pin-dip-ic-socket`: dropped NR#261 kept PE#4163
- `raspberry-pi-proto-hat-shield`: dropped NR#2694 kept PE#2189
- `diffused-green-5mm-led-25-pack-pack-of-25`: dropped NR#1272G kept PE#2338
- `heat-shrinkable-tubing-6mm-1-meter`: dropped NR#3199 kept PE#2423
- `lithium-ion-battery-3-7v-2000mah`: dropped NR#3033 kept PE#2144
- `ni-mh-rechargeable-battery-9v-250mah`: dropped NR#3032 kept PE#2149
- `t-cobbler-kit-for-raspberry-pi-b-2-3`: dropped NR#1510 kept PE#601
- `raspberry-pi-4b-2gb-ram`: dropped NR#3097 kept PE#2016
- `micro-130-dc-motor-3v`: dropped NR#2515 kept PE#391
- `uni-t-ut363s-digital-mini-anemometer`: dropped NR#4089 kept PE#5185
- `robot-arm-gripper-including-digital-servo`: dropped NR#3535 kept PE#382
- `10k-ohm-3296w-trimmer-potentiometer`: dropped NR#2565 kept PE#4218
- `dc-power-jack-2-1mm-barrel-type-pcb-mount`: dropped NR#284 kept PE#1733
- `lm2596-dc-dc-buck-converter-step-down-power-module`: dropped NR#1538 kept PE#466
- `1-2-dn15-brass-motorized-ball-valve-12v-cr02`: dropped KT#7595043881031 kept PE#2166
- `er18505-3-6v-4000mah-li-socl2-battery`: dropped NR#3901 kept PE#2148
- `16v-22uf-smd-aluminum-capacitors`: dropped PE#5089 kept PE#5093
- `20-pin-dip-ic-socket`: dropped NR#338 kept PE#4154
- `bc547-npn-transistor`: dropped NR#845 kept PE#863
- `bc547-npn-transistor`: dropped KT#7578543980615 kept PE#863
- `mb102-breadboard-power-supply-module`: dropped KT#7578027556935 kept PE#609
- `atten-4-core-50w-soldering-iron-heating-element`: dropped NR#3039 kept PE#213
- `capacitive-touch-sensor`: dropped NR#1194 kept PE#240
- `stepper-motor-flexible-coupling-5mm-to-5mm`: dropped NR#1303 kept PE#1149
- `3s-20a-li-ion-battery-18650-bms-board-12-6v`: dropped KT#7590133694535 kept PE#626
- `5-channel-infrared-reflective-sensor-tcrt5000`: dropped NR#3536 kept PE#2289
- `stepper-motor-flexible-coupling-5mm-to-8mm`: dropped PE#716 kept PE#1952
- `stepper-motor-flexible-coupling-5mm-to-8mm`: dropped NR#2745 kept PE#1952
- `esp32-s3-development-board-esp32-s3-wroom-1-n16r8`: dropped NR#3981 kept PE#5340
- `esp32-s3-development-board-esp32-s3-wroom-1-n16r8`: dropped KT#7633566957639 kept PE#5340
- `relay-12v-dc-spdt-power-relay`: dropped NR#1326 kept PE#959
- `ubec-dc-dc-step-down-buck-converter-5v-3a-output`: dropped NR#1420 kept PE#883
- `insulated-ring-terminal-rv2-6-16-14awg`: dropped NR#3789 kept PE#223
- `mpu-6050-accelerometer-gyro`: dropped NR#333 kept PE#226
- `1-x-18650-battery-holder-smd`: dropped NR#2888 kept PE#5299
- `3s-11-1v-10a-battery-management-system-bms-module`: dropped NR#2765 kept PE#5528
- `ppm-encoder-for-pixhawk`: dropped NR#2566 kept PE#1467
- `official-raspberry-pi-5-case-red-white`: dropped NR#3878 kept PE#663
- `ds18b20-temperature-sensor-module`: dropped PE#5590 kept PE#1420
- `dip-switch-4-position`: dropped NR#893 kept PE#1277
- `power-rocker-switch-spst-3a-250v`: dropped NR#2563 kept PE#812
- `wemos-d1-mini-v3-0-0-development-board-esp8266-4mb`: dropped NR#2989 kept PE#2202
- `microsd-card-module-for-arduino`: dropped NR#1539 kept PE#123
- `xh-w1219-dc-12v-dual-display-digital-thermostat`: dropped KT#7573551611975 kept PE#2333
- `8-pin-dip-ic-socket`: dropped NR#260 kept PE#4168
- `data-logging-shield-for-arduino`: dropped NR#767 kept PE#194
- `raspberry-pi-camera-v2-8mp`: dropped NR#2119 kept PE#18
- `st-2308-handheld-heat-gun`: dropped NR#3786 kept PE#5125
- `heat-shrink-tube-mixed-color-kit-328pcs-pack-of-328`: dropped KT#7578028015687 kept PE#1225
- `stm32f401cc-black-pill-development-board`: dropped NR#3656 kept PE#707
- `tilt-switch-sensor-module-sw-520d`: dropped NR#2909 kept PE#310
- `stm32f411-blackpill-development-board`: dropped NR#3696 kept PE#5018
- `5v-4-channel-relay-module`: dropped UT#4735 kept PE#331
- `mk8-extruder-accessories-1-75-0-3mm-nozzle`: dropped PE#2209 kept PE#1901
- `breadboard-mini-400pts`: dropped NR#326 kept PE#951
- `photoelectric-speed-sensor-encoder-coded-disc-code-wheel`: dropped KT#7576291508295 kept PE#5628
- `graphic-lcd-84x48-nokia-5110`: dropped NR#756 kept PE#154
- `lithium-ion-battery-3-7v-500mah`: dropped NR#3030 kept PE#2145
- `rex-c100-temperature-controller-ssr-220v-output`: dropped PE#4250 kept PE#1052
- `microphone-sound-sensor-module`: dropped NR#1339 kept PE#386
- `max7219-dot-matrix-module`: dropped NR#1956 kept PE#314
- `fingerprint-sensor-r503-capacitive-rgb-panel-mount`: dropped NR#3884 kept PE#5083
- `20pf-ceramic-capacitor`: dropped NR#2537 kept PE#4414
- `voice-recognition-module-v3`: dropped KT#7576072814663 kept PE#231
- `dht22-am2302-temperature-and-humidity-sensor`: dropped NR#31 kept PE#1321
- `ht12e-ht12d-encoder-decoder-for-rf-modules`: dropped NR#301 kept PE#104
- `ne555-ic-555-timer-dip-8`: dropped NR#174 kept PE#771
- `a3144-hall-effect-sensor`: dropped KT#7575355064391 kept PE#1476
- `nfc-sticker-ntag215-compatible-with-all-nfc-phones`: dropped NR#2889 kept PE#2251
- `lm2940ct-5-0p-voltage-regulator`: dropped NR#3885 kept PE#5008
- `f450-quadcopter-frame-with-integrated-pcb`: dropped NR#1178 kept PE#304
- `arduino-pro-mini-5v-16mhz`: dropped NR#1944 kept PE#186
- `sandisk-ultra-128gb-microsd-class-10`: dropped NR#3278 kept PE#2019
- `pcf8583p-real-time-clock`: dropped NR#1030 kept PE#2517
- `23hs5628-nema-23-stepper-motor`: dropped KT#7578823098439 kept PE#1280
- `74ls85-4-bit-magnitude-comparator`: dropped NR#1047 kept PE#1678
- `l298-dual-h-bridge-motor-driver`: dropped NR#64 kept PE#36
- `atten-at8502d-hot-air-rework-and-soldering-station`: dropped NR#2905 kept PE#2233
- `bluetooth-module-hc-06`: dropped UT#4903 kept PE#51
- `7-segment-display-2-digit-red`: dropped NR#602 kept PE#326
- `l293d-ic-motor-driver`: dropped NR#813 kept PE#268
- `battery-holder-for-18650-3-7v`: dropped NR#2780 kept PE#664
- `omron-relay-ly2nj-10a-24v`: dropped NR#827 kept PE#1288
- `relay-5v-dc-spdt-power-relay`: dropped NR#918 kept PE#960
- `14-pin-dip-ic-socket`: dropped NR#259 kept PE#839
- `rp2040-zero-mini-development-board`: dropped NR#3978 kept PE#3974
- `tmp36-temperature-sensor`: dropped NR#3465 kept PE#5061
- `sim800l-gprs-gsm-breakout-module`: dropped NR#2053 kept PE#992
- `power-supply-adapter-12v-2a`: dropped NR#729 kept PE#1713
- `tcs34725-rgb-color-recognition-sensor`: dropped KT#7576961843271 kept PE#2138
- `ttgo-t-display-development-board-esp32-wifi-bluetooth-and-1-14-inch-color-display`: dropped NR#3549 kept PE#5344
- `force-sensitive-resistor-0-5`: dropped NR#207 kept PE#254
- `pcb-ruler-15cm`: dropped NR#1157 kept PE#337
- `neo-6m-gps-module-with-eeprom`: dropped NR#2799 kept PE#659
- `sandisk-ultra-32gb-class-10-micro-sd-card`: dropped NR#1756 kept PE#2018
- `crimp-pins-female-for-0-1-housings`: dropped NR#1051 kept PE#1088
- `mq-4-methane-gas-sensor`: dropped NR#905 kept PE#454
- `standard-2-54mm-short-circuit-jumper-cap`: dropped NR#0254 kept NR#254
- `mechanic-alcohol-plastic-liquid-antistatic-splash-proof-esd-fluid-dispenser-180ml`: dropped NR#4017 kept NR#Mechanic TZ01
- `rfid-card-125khz`: dropped KT#7577514770503 kept NR#136
- `micro-hdmi-to-hdmi-cable`: dropped UT#4056 kept NR#735
- `xbee-breakout-board-v2`: dropped NR#2556 kept NR#TEMP-1411
- `vcnl4000-proximity-light-sensor`: dropped KT#7575178903623 kept NR#768
- `db9-male-connector-solder-cup`: dropped NR#2659 kept NR#639
- `9v-battery-holder`: dropped UT#7359 kept NR#895
- `5v-1-channel-relay-module`: dropped KT#7577214550087 kept NR#66
- `5v-1-channel-relay-module`: dropped UT#9704 kept NR#66
- `analog-capacitive-soil-moisture-sensor-corrosion-resistant`: dropped KT#7573693104199 kept NR#2929
- `as608-optical-fingerprint-sensor`: dropped KT#7575563534407 kept NR#3737
- `flame-sensor`: dropped UT#9705 kept NR#2594
- `arduino-uno-r4-wifi`: dropped UT#9625 kept NR#3867
- `uni-t-ut33d-digital-multimeter-with-ncv-palm-sized-2000-counts`: dropped KT#7577995542599 kept KT#7577996099655
- `adapter-24v-3a`: dropped UT#4794 kept UT#7489
- `vga-to-hdmi-converter`: dropped UT#3424 kept UT#3309

## Name truncations over 80 chars (341)

- `flow-control-trainer-with-turbine-flowmeter-w-o-optional-52201-to-52204-order-code-52221`
- `junction-diode-rectifier-filter-characteristics-with-power-supply-and-2-meters-order-code-36182`
- `transbot-ros-robot-python-programming-with-lidar-depth-camera-for-jetson-nano-4gb-sub`
- `experiments-on-single-phase-transformer-open-short-efficiency-and-ratio-order-code-55833`
- `determination-of-internal-resistance-of-a-primary-cell-by-mances-method-using-p-o-box-order-code-55704`
- `12mm-12v-ring-light-self-lock-non-momentary-metal-push-button-switch-green-light`
- `triode-characteristics-with-power-supply-and-2-meters-c-r-v-v-order-code-36150`
- `rotary-encoder-setup-for-speed-and-angle-position-measurement-order-code-52347`
- `fibre-optic-trainer-for-numerical-aperture-and-fibre-loss-measurement-order-code-28505`
- `frequency-of-ac-supply-and-capacitance-of-a-capacitor-by-using-electrical-vibrator-order-code-55778`
- `verification-of-superposition-thevnins-reciprocity-theorems-with-power-supply-and-4-digital-meters-c-r-order-code-36296`
- `measurement-of-temperature-with-thermistor-with-power-supply-and-2-meter-c-r-order-code-36240`
- `displacement-measurement-using-inductive-capacitive-pick-up-system-order-code-52094`
- `3s-bms-12v-20a-11-1v-12-6v-6-cell-18650-lithium-battery-charging-protection-board-battery-management-system-module`
- `focal-length-of-a-convex-lens-plotting-graphs-between-1-u-and-1-v-order-code-55831`
- `to-study-the-characteristics-and-operation-of-a-programmable-counter-order-code-38625`
- `reactive-elements-time-dependent-network-analysis-with-power-supply-and-1-multi-range-meters-order-code-36193`
- `tetrode-characteristics-with-power-supply-and-4-meters-c-r-v-v-order-code-36162`
- `three-terminal-voltage-regulator-with-power-supply-and-2-meters-c-r-order-code-36187`
- `malus-law-cosine-square-law-for-polarisation-of-laser-light-c-r-order-code-55815`
- `opto-electronic-devices-characteristics-with-power-supply-and-3-meters-2-multirange-order-code-36212`
- `verification-of-laws-of-resistance-in-series-and-parallel-combination-using-a-meter-bridge-c-r-order-code-55723`
- `study-of-varactor-diode-characteristics-with-power-supply-and-1-meters-order-code-36249`
- `determination-of-band-gap-in-semiconductor-diode-with-power-supply-and-1-digital-meters-c-r-order-code-36159`
- `conversion-of-galvanometer-into-a-voltmeter-g-to-v-with-power-supply-and-2-meters-c-r-order-code-36290`
- `timer-applications-ic-555-no-1-with-power-supply-and-oscillator-order-code-36177`
- `traffic-light-control-optional-plc-application-board-for-52014-52015-52016-order-code-52024`
- `resolving-power-of-a-diffraction-grating-by-spectrometer-c-r-order-code-55782`
- `study-of-schmitts-trigger-circuit-ic-741-with-power-supply-and-1-meter-order-code-36276`
- `finding-the-focal-length-of-a-convex-lens-by-displacement-method-c-r-order-code-55797`
- `measurement-of-power-power-factor-of-l-r-circuits-with-power-supply-and-4-meters-order-code-36244`
- `to-study-viscus-liquid-damping-of-a-compound-pendulum-determine-its-damping-coifficient-quality-factor-order-code-55893`
- `current-amplification-factor-of-a-transistor-with-power-supplies-and-3-digital-meters-c-r-order-code-36277`
- `fluid-mechanics-laboratory-setup-test-rig-for-bernoullis-theorem-order-code-52371`
- `study-of-inverting-non-inverting-operational-amplifier-with-power-supply-order-code-36250`
- `susceptibility-of-paramagnetic-solution-by-quincke-s-method-c-r-order-code-55747`
- `three-phase-half-controlled-thyristorized-bridge-converter-with-triggering-circuit-with-power-supply-order-code-46558`
- `study-of-unijunction-transistor-u-j-t-with-power-supply-and-2-meters-order-code-36174`
- `verification-of-laws-of-resistance-in-series-and-parallel-combination-using-post-office-box-c-r-order-code-55719`
- `acebott-mp3-voice-broadcast-module-with-128mb-sd-card-easy-plug-compatible-with-esp32-arduino`
- `transistor-feed-back-amplifier-with-power-supply-and-1khz-oscillator-order-code-36157`
- `intelligent-transportation-education-kit-year-1-level-1-textbook-blockly-programming`
- `study-of-crystal-detector-with-power-supply-and-2-meters-c-r-order-code-36213`
- `dc-to-dc-6-24v-to-5v-3a-usb-output-step-down-power-charger-with-adjustable-buck-converter`
- `determination-of-electronic-charge-by-using-a-rectifier-with-power-supply-and-2-meters-c-r-order-code-36257`
- `water-level-measurement-trainer-using-inductive-capacitive-transducer-order-code-52091`
- `transistor-biasing-techniques-stability-with-power-supply-1khz-oscillator-and-3-meters-order-code-36203`
- `fnirsi-1014d-2-in-1-dual-channel-100mhz-1gs-s-digital-oscilloscope-signal-generator`
- `4s-high-current-up-to-30a-lithium-battery-protection-board-four-series-of-14-8v-16-8v`
- `study-of-variation-of-power-factor-with-frequency-of-a-given-coil-using-cro-order-code-55729`
- `measurement-of-inductance-and-capacitance-by-maxwells-l-c-bridge-with-power-supply-and-oscillator-c-r-order-code-36230`
- `calibration-of-a-voltmeter-with-the-help-of-a-potentiometer-c-r-order-code-55708`
- `study-of-complimentary-symmetry-transistor-power-amplifier-with-power-supply-and-1-meters-order-code-36225`
- `acebott-0-36inch-4-digit-tube-display-module-red-led-display-easy-plug-compatible-with-esp32-arduino`
- `measurement-of-high-resistance-by-substitution-method-using-nanoammeter-c-r-order-code-55787`
- `waveshare-ethernet-usb-hub-hat-b-for-raspberry-pi-series-1x-rj45-3x-usb-2-0`
- `rii-2-4ghz-mini-wireless-keyboard-with-touchpad-qwerty-led-backlit-portable-keyboard`
- `verification-of-laws-of-resistance-in-series-and-parallel-combination-using-ammeter-and-voltmeter-c-r-order-code-55718`
- `to-study-and-determine-the-velocity-of-sound-in-air-using-the-quinckes-tube-method-order-code-55895`
- `dispersive-power-of-a-plane-transmission-diffraction-grating-c-r-order-code-55772`
- `variable-three-terminal-voltage-regulator-with-power-supply-and-2-meters-order-code-36198`
- `study-of-forbidden-energy-gap-with-p-s-1-digital-meter-c-r-order-code-36299`
- `analog-digital-mixed-signal-simulation-academic-research-5-user-order-code-36360`
- `optical-transducers-trainer-photoconductive-cell-photovoltaic-cell-phototransistor-pin-photodiode-order-code-52004`
- `transistor-characteristics-with-4tr-power-supply-and-dual-range-meters-c-r-order-code-36153`
- `critical-potentials-of-an-atomic-gas-filled-in-electronic-valve-with-power-supply-and-1-digital-meter-order-code-36297`
- `12mm-12v-ring-light-self-lock-non-momentary-metal-push-button-switch-blue-light`
- `study-of-direct-coupled-amplifier-and-its-frequency-response-with-power-supply-order-code-36224`
- `determination-of-specific-resistance-of-amaterial-and-difference-between-to-small-resistances-using-carey-fosters-bridge-order-code-55725`
- `square-and-triangular-wave-generator-with-positive-negative-feedback-with-power-supply-using-op-amp-order-code-36260`
- `the-wave-length-of-sodium-light-and-thickness-of-mica-sheet-with-the-help-of-a-fresnels-bi-prism-order-code-55783`
- `voltage-to-current-converter-v-to-i-with-power-supply-and-2-meters-c-r-order-code-36264`
- `relationship-between-the-resistance-and-length-of-wire-using-voltmeter-and-ammeter-order-code-55717`
- `600pcs-24-type-ceramic-capacitor-assortment-kit-smd-mlcc-capacitors-10pf-10uf-50v-pack-of-600`
- `measurement-of-wavelength-of-sodium-light-by-diffraction-grating-using-spectrometer-c-r-order-code-55760`
- `malus-law-cosine-square-law-for-plane-polarised-light-by-photo-voltaic-cell-c-r-order-code-55768`
- `cfh-104-advanced-hydraulics-trainer-double-sided-application-maintenance-training-systems`
- `electrical-thermionic-fundamentals-trainer-or-work-function-of-tungsten-richardsons-equation-v-v-c-r-order-code-36293`
- `motorised-antenna-trainer-with-plotting-software-and-22-antennas-order-code-10010`
- `voltage-regulator-ic-723-with-power-supply-and-2-dual-range-meters-order-code-36186`
- `study-of-r-c-circuit-with-an-ultra-low-frequency-ac-source-with-power-supply-and-3-centre-0-meters-order-code-36239`
- `finding-the-focal-length-of-a-convex-mirror-using-1-plane-mirror-2-convex-lens-c-r-order-code-55798`
- `study-of-temperature-on-off-controller-with-thermistor-with-power-supply-c-r-order-code-36243`
- `study-of-recovery-time-of-diodes-with-power-supply-and-1-meter-order-code-36256`
- `universal-plc-fatek-trainer-digital-12-input-8-output-analog-input-4-output-2-order-code-52019gn`
- `high-resistance-measurment-by-leakage-method-ballistic-using-galvanometer-order-code-55889`
- `dds-signal-generator-trigonometric-wave-sinusoidal-square-sawtooth-wave-kit-1hz-65534hz`
- `level-control-trainer-with-capacitance-type-level-transmitter-order-code-52225`
- `study-of-r-c-circuits-with-varying-emf-power-supply-and-1-digital-dual-range-meter-order-code-36228`
- `study-of-diode-clipping-circuits-with-power-supply-and-1-meters-order-code-36211`
- `experiments-with-sonometer-find-out-frequency-of-a-c-mains-c-r-order-code-55779`
- `study-of-thermo-e-m-f-using-digital-d-c-microvoltmeter-c-r-order-code-55731`
- `cardinal-points-of-a-system-of-two-thin-convergent-lenses-separated-by-a-distance-order-code-55836`
- `determination-of-youngs-modulus-modulus-of-rigidity-and-poissons-ratio-by-searles-apparatus-order-code-55744`
- `determination-of-the-resistance-of-a-galvanometer-by-kelvins-method-using-p-o-box-order-code-55705`
- `dielectric-constant-of-a-specimen-liquid-at-frequency-by-lecher-wire-c-r-order-code-55818`
- `wave-length-of-laser-light-by-diffraction-grating-method-c-r-order-code-55816`
- `dc-12v-83amp-1000watt-smps-ac-110v-220v-to-dc-12volt-universal-voltage-regulated-transformer`
- `pentode-characteristics-with-power-supply-and-2-meters-c-r-v-v-order-code-36151`
- `phase-and-frequency-determination-of-electrical-signals-using-a-cro-lissajous-figures-order-code-36307`
- `study-of-the-variation-in-potential-drop-with-length-of-wire-by-using-a-potentiometer-c-r-order-code-55710`
- `transducer-instrumentation-trainer-exhaustive-practical-course-order-code-52051`
- `serial-to-prallel-parallel-to-serial-module-ic-74595-ic-74165-order-code-43253`
- `peak-average-voltage-determination-in-an-a-c-circuit-with-power-supply-and-2-meters-order-code-36199`
- `determination-of-internal-resistance-of-a-cell-using-voltmeter-ammeter-c-r-order-code-55720`
- `acebott-large-capacitive-touch-4-4-matrix-keypad-module-easy-plug-compatible-with-esp32-arduino`
- `determination-of-velocity-of-sound-in-air-by-standing-wave-method-using-speaker-microphone-and-cro-order-code-55728`
- `measurement-of-capacitance-by-wein-bridge-with-power-supply-and-oscillator-order-code-36231`
- `calibration-of-an-ammeter-with-the-help-of-a-potentiometer-c-r-order-code-55709`
- `plc-delta-trainer-8-input-6-output-optional-application-board-for-plc-order-code-52017`
- `advanced-fiber-optic-trainer-dual-channel-pc-pc-communication-facility-order-code-28511`
- `focal-length-of-a-combination-of-two-lenses-using-nodal-slide-assembly-c-r-order-code-55822`
- `refractive-index-of-prism-using-sodium-light-by-spectrometer-c-r-order-code-55761`
- `acebott-dht11-temperature-and-humidity-sensor-easy-plug-compatible-with-esp32-arduino`
- `absorption-coefficient-of-a-liquid-with-the-help-of-photo-voltaic-cell-c-r-order-code-55757`
- `op-amp-used-as-scalar-summer-and-voltage-follower-with-power-supply-order-code-36303`
- `traffic-light-control-optional-plc-application-board-for-52014-52015-52016-order-code-52023`
- `meldes-experiments-by-using-electrically-maintained-tuning-fork-order-code-55776`
- `intelligent-transportation-education-kit-year-1-level-1-textbook-arduino-programming`
- `determination-of-internal-resistance-of-a-d-c-power-source-with-power-supply-and-2-digital-meters-c-r-order-code-36278`
- `activation-energy-of-a-thermistor-with-p-s-1-digital-meter-c-r-order-code-36300`
- `determination-of-stefans-constant-black-body-radiation-order-code-55898`
- `three-phase-full-wave-ac-voltage-controller-without-neutral-configuration-order-code-46710`
- `determination-of-mechanical-equivalent-of-heat-j-by-electrical-method-joules-calorimeter-order-code-55713`
- `study-of-multivibrators-bmv-amv-mmv-using-ic-555-with-power-supply-and-oscillator-1khz-order-code-36236`
- `silicon-controlled-rectifier-characteristics-with-power-supply-and-2-meters-order-code-36156`
- `lummer-brodhum-lb-photometer-illuminating-power-of-two-given-source-of-light-c-r-order-code-55829`
- `5v-step-up-power-module-lithium-battery-charging-protection-board-usb-for-diy-charger-134n3p`
- `passive-filters-constant-k-low-high-and-band-m-derived-low-high-order-code-36134`
- `semi-conductor-devices-characteristics-with-power-supply-and-3-multi-range-meters-order-code-36184`
- `verification-of-child-s-law-with-power-supply-and-2-meters-1-multi-range-c-r-v-v-order-code-36158`
- `variation-of-the-angle-of-rotation-of-the-plane-of-polarisation-using-polarimeter-order-code-55759`
- `transistor-series-shunt-voltage-regulated-power-supplies-in-2-meters-c-r-order-code-36206`
- `ionisation-potential-of-mercury-using-gas-filled-diode-with-power-supply-and-2-digital-meters-v-v-c-r-order-code-36292`
- `dispersive-power-of-the-material-of-the-prism-by-the-spectrometer-c-r-order-code-55784`
- `study-of-the-charge-and-discharge-of-condenser-through-a-resistance-using-neon-bulb-with-power-supply-and-1-digital-meter-order-code-36286`
- `optical-angle-encoder-setup-for-angular-position-displacement-measurement-order-code-52274`
- `magnifying-power-of-telescope-by-the-slit-method-using-a-microscope-c-r-order-code-55774`
- `comparative-study-of-bridge-rectifier-and-precision-rectifier-using-op-amp-with-power-supply-and-1-meter-order-code-36259`
- `study-of-variation-of-total-thermal-radiation-with-temperature-with-power-supply-and-2-dual-range-meters-c-r-order-code-36253`
- `r-f-l-c-oscillators-hartleys-colpitts-clapps-with-power-supply-order-code-36126`
- `determination-of-the-capacitance-of-a-capacitor-using-coulombmeter-c-r-order-code-55789`
- `brewsters-angle-and-refractive-index-of-glass-by-using-spectrometer-polaroid-c-r-order-code-55767`
- `study-of-or-and-nand-gates-using-nand-gate-to-make-or-nor-not-and-ex-or-gates-order-code-38623`
- `plancks-constant-by-vacuum-type-photo-cell-with-three-filters-order-code-55817`
- `combined-set-up-for-the-above-three-experiments-i-e-es-203-es-204-es-205-c-r-order-code-55706`
- `3-7v-lithium-battery-protection-board-for-polymer-18650-bonding-pad-can-spot-weld-3a-overcurrent-value`
- `linear-i-c-trainer-with-power-supply-oscillator-and-2-multi-range-meters-order-code-36101`
- `verification-of-ohms-law-series-parallel-circuits-with-power-supply-and-2-meters-c-r-order-code-36223`
- `determination-of-internal-resistance-of-a-cell-using-voltmeter-and-resistance-box-c-r-order-code-55724`
- `d8mm-shaft-5840-31zy-12v-250rpm-min-high-torque-brushless-dc-worm-gear-reduction-motor`
- `pc-based-32-channel-logic-analyzer-250mhz-256k-memory-2-trigger-levels-expandable-to-64-channels-order-code-40547`
- `study-of-miller-sweep-circuit-with-power-supply-and-multi-range-oscillator-order-code-36238`
- `brewsters-angle-and-refractive-index-of-glass-using-laser-c-r-order-code-55813`
- `transistor-audio-amplifier-with-power-supply-and-different-loads-order-code-36255`
- `determination-of-the-ballistic-constant-of-a-ballistic-galvanometer-c-r-order-code-55745`
- `dc-dc-3a-step-down-regulated-power-module-car-charger-dual-usb-output-9v-12v-24v-36v-to-5v`
- `measurement-and-control-of-temperature-using-rtd-transducer-c-r-order-code-52002`
- `measurement-of-temperature-co-efficient-of-resistance-with-power-supply-and-2-dual-range-meters-c-r-order-code-36227`
- `elevator-control-optional-plc-application-board-52014-52015-52016-order-code-52022`
- `to-determine-the-co-efficient-of-viscosity-of-a-given-viscous-liquid-by-measuring-terminal-velocity-of-a-given-spherical-body-order-code-55903`
- `stefans-law-of-radiation-by-using-an-in-candescent-lamp-with-power-supply-and-2-digital-meters-c-r-order-code-36285`
- `8-bit-multiplying-digital-to-analog-d-to-a-converter-based-on-ad1408-trainer-order-code-38638`
- `verification-of-laws-network-theorems-in-dc-circuits-with-power-supply-and-2-meters-c-r-order-code-36165`
- `comparison-of-electro-motive-forces-emfs-of-two-primary-cells-by-using-a-potentiometer-order-code-55712`
- `to-convert-a-galvanometer-into-volt-amp-meter-and-to-study-resistance-laws-and-a-multimeter-with-power-supply-and-2-galvanometer-order-code-36200`
- `verification-of-kirchoff-s-law-for-dc-circuits-with-power-supply-and-2-meters-c-r-order-code-36215`
- `flat-head-16mm-3v-6v-ring-light-non-latching-metal-push-button-switch-red-light`
- `to-verify-the-truth-table-of-basic-logic-gates-or-and-nor-nand-ex-nor-ex-or-ex-nor-and-not-order-code-38701`
- `diode-zener-diode-characteristics-with-power-supply-and-2-dual-range-meters-c-r-order-code-36152`
- `digital-logic-trainer-cmos-logic-trainer-board-based-on-74c-4000-series-order-code-33511`
- `displacement-measurement-trainer-using-ldr-photo-transistor-and-photo-diode-setup-order-code-52093`
- `fluid-mechanics-laboratory-setup-test-rig-for-minor-losses-in-pipes-order-code-52369`
- `to-study-the-behavior-of-light-emitting-diode-led-with-power-supply-and-2-meters-c-r-order-code-36232`
- `integrating-differentiating-and-clamping-circuits-with-power-supply-and-multi-range-oscillator-order-code-36155`
- `comparative-study-of-ce-cb-cc-amplifiers-with-power-supply-and-oscillator-1khz-order-code-36210`
- `fresnels-formula-for-the-reflection-of-light-by-spectrometer-c-r-order-code-55770`
- `current-to-voltage-converter-v-to-i-with-power-supply-and-2-meters-c-r-order-code-36265`
- `programmable-logic-controller-demonstrator-plc-allen-bradley-order-code-52061`
- `sgp41-air-5v-measurement-tvoc-eco2-formaldehyde-carbon-dioxide-detector-gas-sensor`
- `optical-rotary-encoder-setup-for-speed-measurement-i-e-contact-type-speed-measurement-setup-order-code-52275`
- `acebott-0-96-inch-oled-lcd-module-white-backlight-128x64-easy-plug-compatible-with-esp32-arduino`
- `acebott-infrared-obstacle-avoidance-sensor-easy-plug-compatible-with-esp32-arduino`
- `advanced-antenna-trainer-with-variable-frequency-550-mhz-850-mhz-and-22-antennas-order-code-10012`
- `hybrid-parameters-of-a-transistor-with-power-supply-1khz-oscillator-and-1-meters-order-code-36191`
- `determination-of-the-resistance-capacitance-of-a-capacitor-with-power-supply-and-4-meters-c-r-order-code-36252`
- `to-determination-of-mechanical-equivalent-of-heat-by-j-callendar-and-barnes-method-order-code-55727`
- `charging-and-discharging-of-a-condenser-with-power-supply-and-2-multi-range-meters-order-code-36183`
- `speed-measurement-using-digital-stroboscope-proximity-sensor-order-code-52350`
- `semi-conductor-diode-characteristics-with-power-supply-and-2-dual-range-meters-c-r-order-code-36169`
- `amplitude-modulation-and-demodulation-with-power-supply-oscillator-and-1-meters-v-v-order-code-36196`
- `comparison-of-capacities-of-two-condensers-using-coulombmeter-c-r-order-code-55785`
- `study-of-rise-and-decay-of-current-in-an-inductive-circuit-plotting-curves-order-code-55721`
- `determination-of-resistance-of-a-given-wire-using-p-o-box-and-the-specific-resistance-of-the-material-of-the-wire-c-r-order-code-55703`
- `acebott-raindrop-sensor-vapor-sensor-steam-sensor-easy-plug-compatible-with-esp32-arduino`
- `calibration-of-flow-meters-setup-orifice-ventury-rotameter-trainer-with-digital-turbine-flowmeter-52253`
- `vacuum-tube-characteristics-for-diode-triode-tetrode-pentode-with-power-supply-and-5-meters-c-r-v-v-order-code-36163`
- `study-of-null-balancing-techniques-of-op-amp-with-power-supply-order-code-36237`
- `study-of-lcr-circuits-with-an-ac-source-having-power-amplifier-with-power-supply-and-1-digital-meter-order-code-36241`
- `pc-based-motorised-antenna-trainer-stepper-motor-unit-tx-frequency-86-860-mhz-pll-22-antennas-radiation-plot-software-with-pc-interface-order-code-10006`
- `refractive-indices-m0-and-me-of-calcite-for-the-ordinary-and-extra-ordinary-rays-using-spectrometer-and-sodium-light-c-r-order-code-55773`
- `ens160-aht21-carbon-dioxide-air-quality-temperature-and-humidity-sensor-co2-eco2-tvoc`
- `5inch-capacitive-touch-screen-lcd-h-slimmed-down-version-800-480-hdmi-toughened-glass-panel-low-power`
- `thyratron-characteristics-with-power-supply-and-3-meters-c-r-v-v-order-code-36181`
- `mini-enc28j60-ethernet-lan-network-module-for-arduino-51-avr-spi-pic-stm32-lpc-ethernet`
- `measurement-of-emf-unknown-resistance-by-crompton-potentiometer-c-r-order-code-55826`
- `study-of-electro-magnetic-induction-and-verification-of-faradays-laws-order-code-55732`
- `universal-plc-allen-bradley-trainer-digital-8-input-7-output-order-code-52020j`
- `elliptically-polarised-light-by-means-of-a-babinet-compensator-c-r-order-code-55824`
- `setup-for-automatic-door-closing-and-opening-using-proximity-detector-order-code-52282`
- `diode-characteristics-with-power-supply-and-2-meters-c-r-v-v-order-code-36149`
- `thermistor-characteristics-with-power-supply-1-digital-meters-c-r-order-code-36160`
- `study-of-op-amp-input-bias-current-output-offset-voltage-slew-rate-with-power-supply-order-code-36305`
- `conveyor-belt-optional-plc-application-board-for-52014-52015-52016-52018-52019-order-code-52025`
- `conversion-of-galvanometer-into-an-ammeter-g-to-a-with-power-supply-and-2-meters-c-r-order-code-36291`
- `study-of-or-and-not-logic-gates-using-discrete-components-and-comparison-with-ttl-ics-order-code-38624`
- `transistor-bias-stability-with-power-supply-1khz-oscillator-and-2-meters-order-code-36161`
- `dht-shield-for-wemos-d1-mini-dht11-single-bus-digital-temperature-humidity-sensor`
- `voltage-multipliers-with-ac-voltage-10-20-30-40v-at-10ma-digital-ameter-and-voltmeter-cr-order-code-36368`
- `phase-difference-in-l-c-r-circuits-with-power-supply-and-1-multi-range-meters-order-code-36201`
- `lithium-battery-protection-board-3s-pcb-11-1v-12v-12-6v-with-recovery-maximum-transition-current-10a-13a`
- `study-of-phase-measurement-by-super-position-with-power-supply-and-1-multi-range-meter-c-r-order-code-36258`
- `three-phase-fully-controlled-thyristorized-bridge-converter-with-triggering-circuit-with-power-supply-order-code-46559`
- `katers-reversible-pendulum-determination-of-value-of-acceleration-due-to-gravity-at-a-place-c-r-order-code-55830`
- `zener-regulated-and-ic-regulated-power-supply-with-power-supply-and-3-digital-meters-c-r-order-code-36294`
- `fiber-optic-connectorization-kit-with-mechanical-splice-order-code-order-code-28521`
- `measurement-of-angular-displacement-using-potentiometric-resistive-and-capacitive-transducer-study-their-characteristics-order-code-52092`
- `fluid-mechanics-laboratory-setup-test-rig-for-major-losses-in-pipe-order-code-52370`
- `physiograph-ecg-eeg-eog-emg-pcg-gsr-rrm-pmg-temp-any-6ch-usb-order-code-bm2176`
- `measurement-of-resistivity-of-semiconductor-by-four-probe-method-at-different-temperatures-and-determination-of-the-band-gap-c-r-order-code-55746`
- `determination-of-impedance-of-r-c-circuits-at-different-frequencies-with-2-dual-range-meters-order-code-36216`
- `8-bit-analog-to-digital-converter-a-to-d-based-on-adc-0800-trainer-order-code-38637`
- `timer-applications-ic-555-no-2-with-power-supply-and-2-oscillator-order-code-36248`
- `measurement-of-inductance-capacitance-using-impedance-same-impedance-different-frequencies-order-code-55912`
- `determination-of-resistance-of-given-wire-using-meter-bridge-and-the-specific-resistance-of-the-material-of-the-wire-order-code-55722`
- `integrating-system-using-junction-diode-with-power-supply-and-1-meters-order-code-36202`
- `conductivity-of-a-solution-using-p-o-box-and-moving-coil-galvanometer-c-r-order-code-55781`
- `to-measure-a-given-low-resistance-with-the-help-of-potentiometer-meter-bridge-order-code-55904`
- `fast-switching-schottky-diode-kit-set-1n4148-1n4007-1n5819-1n5399-1n5408-1n5822-fr107-fr207-8values-100pcs-pack-of-100`
- `sa6-6ghz-portable-spectrum-analyzer-rf-spectrum-analyzer-signal-tester-handheld`
- `triac-characteristics-with-power-supply-and-3-dual-range-meters-order-code-36166`
- `determination-of-internal-resistance-of-primary-cell-by-using-a-potentiometer-c-r-order-code-55707`
- `comparison-of-capacities-by-the-method-of-mixtures-using-coulombtmeter-c-r-order-code-55788`
- `voltage-to-frequency-converter-v-tof-with-power-supply-and-1-meter-c-r-order-code-36266`
- `advanced-antenna-trainer-with-variable-frequency-550-mhz-850-mhz-and-11-antennas-order-code-10011`
- `differential-phase-shift-keying-modulation-demodulation-dpsk-trainer-order-code-40515`
- `ac-regulators-using-triac-anti-parallel-thyristor-and-triac-diac-with-power-supply-order-code-46537`
- `ttgo-t-display-development-board-esp32-wifi-bluetooth-and-1-14-inch-color-display`
- `discrete-component-trainer-with-power-supply-oscillator-and-3-multi-range-meters-order-code-36185`
- `elliptically-polarised-light-by-means-of-a-photo-voltaic-cell-c-r-order-code-55769`
- `voltage-controlled-oscillator-v-c-o-trainer-with-power-supply-order-code-36298`
- `water-level-control-optional-plc-application-board-for-52014-52015-52016-order-code-52021`
- `power-power-factor-in-series-lcr-circuits-using-single-phase-with-power-supply-and-4-meters-order-code-36226`
- `acebott-water-level-sensor-droplet-detection-module-easy-plug-compatible-with-esp32-arduino`
- `digital-logic-trainer-ttl-logic-trainer-board-based-on-74-series-order-code-33510`
- `study-of-lr-circuit-with-a-source-of-alternating-emf-with-power-supply-and-4-meters-order-code-36209`
- `basic-pneumatic-trainer-kit-with-inclined-profile-w-o-compressor-order-code-52102`
- `study-of-r-c-circuits-with-a-source-of-alternating-e-m-f-with-power-supply-and-2-multi-range-meters-order-code-36229`
- `dd05cvsa-6w-5v-ups-mobile-power-2-in-1-board-charger-amp-step-up-dc-dc-converter-module-for-18650-lithium-battery`
- `nelkit-arduino-smart-home-builder-kit-iot-home-automation-innovation-nerokas-experimental-learning-kit`
- `terravolt-12v-17500mah-17-5ah-high-performance-lithium-ion-battery-charger-included`
- `l9110s-h-bridge-stepper-motor-dual-dc-stepper-motor-driver-board-module-l9110-for-arduino`
- `xh-m604-charge-control-module-dc-6-60v-battery-protection-board-controller-for-lithium-lead-acid-battery`
- `ttgo-t-display-development-board-esp32-wifi-bluetooth-and-1-14-inch-color-display`
- `nelkit-solar-tracker-kit-renewable-energy-engineering-nerokas-experimental-learners-kit`
- `nelkit-esp32-controlled-smart-farm-iot-starter-kit-the-intelligent-farmer-nerokas-experimental-learning-kit`
- `sony-energy-devices-murata-inr18650-cylindrical-li-ion-rechargeable-battery-cell`
- `mechanic-alcohol-plastic-liquid-antistatic-splash-proof-esd-fluid-dispenser-180ml`
- `dc-12v-36w-3a-fast-charging-discharging-uninterruptible-power-supply-for-3s-18650-lithium-automatic-switching`
- `nelkit-smart-home-automation-kit-smart-intelligent-living-kit-esp32-nerokas-experimental-learning-kit`
- `58mm-plastic-double-row-rotating-robot-omni-directional-wheels-for-robot-kits-motors-tire-pair`
- `inmp441mems-microphone-module-hinmp441-mems-high-precision-omnidirectional-microphone-module-with-a-24-bit-i2s-interface`
- `nelkit-esp32-cam-s3-wroom-1-n16r8-ai-vision-camera-module-kit-computer-vision-innovator-nerokas-experimental-learning-kit`
- `nelkit-3-in-1-4wd-mechanical-robotic-arm-smart-car-kit-robotics-mechanical-engineering-nerokas-experimental-learning-kit`
- `lithium-battery-pack-full-combo-diy-kit-12v-17-5-ah-21-batteries-included-unassembled`
- `gm65-1d-2d-barcode-scanner-bar-code-reader-qr-code-reader-module-cmos-with-cable-usb2-0-uart-cmos`
- `mechanic-alcohol-plastic-liquid-antistatic-splash-proof-esd-fluid-dispenser-180ml`
- `nelkit-eco-friendly-smart-house-kit-sustainable-green-home-nerokas-experimental-learners-kit`
- `ms5611-01ba03-high-precision-atmospheric-pressure-sensor-module-i2c-spi-interface`
- `nelkit-xy-plotter-writing-drawing-machine-kit-creative-art-engineering-nerokas-experimental-learning-kit-stem-steam-kits`
- `nelkit-arduino-diy-smart-watch-kit-wearable-electronics-soldering-nerokas-experimental-learners-kit`
- `dc-motor-speed-regulation-module-pwm-regulator-controller-switch-20a-motor-driver`
- `powered-usb-hub-10-ports-36w-usb-3-0-data-hub-with-12v-3a-power-adapter-for-computer`
- `6-30v-adjustable-relay-timer-cycle-module-switch-trigger-time-delay-circuit-board`
- `esp32-s3-cam-wi-fi-bluetooth-onboard-esp32-s3-1-n16r8-module-with-ov3660-camera-micro-usb-development-programming-board`
- `frsky-2-4ghz-taranis-x9d-plus-and-x8r-combo-digital-telemetry-radio-system-mode-1`
- `supreme-robotics-starter-kit-the-new-ultimate-leareners-kit-for-use-with-arduino-raspberry-pi-or-esp-for-ages-8`
- `esp8266-esp32-wrover-development-board-test-programmer-socket-downloader-for-esp-01-esp01s-esp12-esp32-universal`
- `nelkit-deepseek-esp32-s3-ai-chatbot-kit-with-1-54-oled-interactive-ai-nerokas-experimental-learning-kit`
- `mpx5100-0-to-100kpa-differential-gauge-and-absolute-integrated-pressure-sensor`
- `a9g-pudding-sms-voice-wireless-data-transmission-gprs-gsm-gps-positioning-iot-development-board`
- `triple-car-charger-socket-usb-outlets-pd-18w-qc3-0-with-button-switch-digital-led-voltmeter-12v-24v`
- `skyrc-b6neo-balance-lipo-battery-charger-for-1s-6s-lipo-li-ion-lihv-1-15s-nimh-nicd-dc-200w-pd-80w-smart-battery-charger-discharger-and-storage-blue-red-type-c`
- `raspberry-pi-zero-w-3-model-b-b-a-2-1-5mp-1080p-ov5647-hd-video-sensor-webcam-night-vision-camera-sc15-1`
- `2-8-inch-320x240-spi-serial-tft-touch-lcd-module-display-with-driver-ic-ili9341-with-touch-function-stylus`
- `7-in-1-soil-npk-nitrogen-n-phosphorus-p-potassium-k-soil-moisture-temperature-ph-ec-sensor-modbus-rtu-rs485-ip68-5-30v`
- `vnh2sp30-high-power-motor-driver-14a-30a-max-single-monster-motor-driver-module`
- `7-800x480-tft-dsi-capacitive-touchscreen-compatible-with-raspberry-pi-5-4b-3b-3b`
- `18650-lithium-ion-battery-inr-3-7v-cell-2600mah-for-electric-bicycles-scooters-battery-pack`
- `waterproof-ultrasonic-sensor-for-arduino-esp32-home-assistant-ip67-3-450cm-uart-a02yyuw`
- `stem-electronic-circuit-blocks-kit-for-kids-53-pcs-build-150-experiments-electricity-learning-science-pack-of-53`
- `physics-geometric-optics-experiment-kit-exploring-the-refraction-and-reflection-of-light-with-concave-and-convex`
- `2-0mm-jst-connector-set-male-pcb-header-female-with-15cm-wire-2-10-pin-26awg`
- `2-54mm-jst-connector-set-male-pcb-header-female-with-15cm-wire-2-10-pin-26awg`
- `industrial-folding-8x-magnifier-desk-lamp-for-soldering-circuit-board-repair-and-detailed-inspection-work`
- `433mhz-universal-wireless-remote-control-switch-dc-12v-1ch-relay-module-2-transmitters-receiver`
- `36w-high-power-electric-desoldering-sucker-with-heat-resistant-nozzle-for-pcb-repair`
- `16-in-1-sensor-module-ultimate-starter-kit-arduino-esp32-raspberry-pi-compatible`
- `37-in-1-sensor-module-ultimate-starter-kit-arduino-esp32-raspberry-pi-compatible`
- `45-in-1-sensor-module-ultimate-starter-kit-arduino-esp32-raspberry-pi-compatible`
- `2-dof-aluminum-pan-and-tilt-servo-bracket-kit-for-mg995-mg996r-standard-servos`
- `0805-smd-led-single-colour-led-strips-pack-of-10-pcs-multiple-colours-available-pack-of-10`
- `rm065-trimming-potentiometer-preset-trimpot-variable-resistor-multiple-values-available`
- `mini-dt830b-lcd-digital-multimeter-voltmeter-ammeter-ohmmeter-circuit-tester`
- `helping-hand-third-hand-tool-soldering-iron-stand-with-magnifying-glass-and-led-light`
- `alligator-clips-electrical-diy-test-leads-alligator-double-ended-crocodile-clips-10pcs-pack-of-10`
- `mini-360-dc-dc-adjustable-step-down-power-supply-module-ultra-small-buck-converter`
- `lm2596-3a-dc-dc-adjustable-step-down-buck-converter-module-with-voltmeter-display`
- `lm2576hvt-5-0-3a-step-down-switching-voltage-regulator-high-voltage-fixed-5v-to-220-package`
- `lm35dz-precision-analog-temperature-sensor-available-as-bare-to-92-or-waterproof-probe`
- `74hc259d-8-bit-addressable-latch-1-to-8-demultiplexer-ic-16-pin-soic-surface-mount-package`
- `cd4050be-hex-non-inverting-buffer-logic-level-converter-ic-16-pin-dip-package`
- `24-pin-dip-ic-socket-adaptor-available-in-0-300-narrow-0-600-wide-body-through-hole`
- `atmega328p-pu-8-bit-avr-microcontroller-dip-28-with-without-arduino-bootloader`
- `hxyp-2s-a18-18650-2s-4a-bms-lithium-ion-protection-board-with-cell-balancing-7-4v-8-4v`
- `3s-25a-bms-lithium-ion-battery-protection-board-with-cell-balancing-11-1v-12-6v`
- `automatic-irrigation-module-diy-kit-soil-moisture-detection-automatic-water-pumping`
- `w1088-dual-led-digital-temperature-sensor-meter-controller-thermostat-12v-aquarium-incubator-thermoregulator`
- `3s-10a-bms-lithium-ion-battery-protection-board-with-cell-balancing-11-1v-12-6v`
- `4s-lithium-ion-18650-battery-balance-board-14-8v-16-8v-full-charge-balancing-circuit`
- `multiple-power-standard-battery-charger-for-aa-aaa-9v-ni-mh-ni-cd-220v-ac`
- `mcp73871-solar-lithium-battery-charging-module-with-power-path-management-5v-dc`
- `high-precision-lc100a-digital-inductance-capacitance-meter-lc100-series-tester-lc100a-lc100s`
- `0-56-4-digit-7-segment-red-led-display-module-5641as-common-cathode-numeric-display`
- `8x8-mini-red-led-dot-matrix-display-module-3mm-leds-common-cathode-64-pixel-matrix`
- `4s-40a-bms-lithium-ion-battery-protection-board-with-cell-balancing-enhanced-version-14-8v`
- `4s-100a-bms-lithium-ion-battery-protection-board-with-cell-balancing-14-8v-16-8v`
- `3-5-inch-480-320-spi-tft-lcd-module-display-screen-with-touch-panel-and-ili9488-driver`
- `3-7v-650mah-lithium-polymer-lipo-rechargeable-battery-with-protection-circuit`
- `max471-voltage-current-sensor-module-high-precision-detection-board-charge-discharge-monitor`
- `esp32-cam-ov2640-camera-wifi-wireless-module-with-usb-development-programming-board`

## Fallback category assignments (73)

- `6045-6-4-5-black-propeller-props-cw-ccw` — PE | path: 3-inch-to-7-inch-propellers | 6045 6×4.5 Black Propeller Props CW CCW
- `c-beam-linear-rail-40x80-c-type-linear-guide-500m` — PE | path: aluminum-extrusion-and-accessories | C-Beam Linear Rail 40x80 C-Type Linear guide 500m
- `91803g-c-2-4g-4ch-vt-radio-system-remote-receiver` — PE | path: rc-transmitter-and-receiver | 91803G-C 2.4G 4CH VT Radio System Remote & Receiver
- `nano-double-sided-adhesive-tape` — PE | path: workbench-accessories | Nano double-sided adhesive tape
- `ch340g-usb-to-ttl-converter-uart` — PE | path: logic-converter | CH340G USB to TTL converter UART
- `uni-t-test-lead-cat-iii-1000v-cat-iv-600v-10a` — PE | path: measurement-probes-and-clips | Uni-T Test Lead CAT III 1000V/CAT IV 600V 10A
- `uni-t-test-lead-cat-iii-1000v-cat-iv-600v-20a` — PE | path: measurement-probes-and-clips | Uni-T Test Lead CAT III 1000V/CAT IV 600V 20A
- `1245-propellers-pair-12x4-5-cw-ccw` — PE | path: drones-parts / propeller / 11-inch-and-above | 1245 Propellers Pair 12x4.5" CW+CCW
- `c-beam-linear-rail-40x80-c-type-linear-guide-1000m` — PE | path: aluminum-extrusion-and-accessories | C-Beam Linear Rail 40x80 C-Type Linear guide 1000m
- `200-x-20m-high-temp-resistant-adhesive-tape` — PE | path: pvc-insulation-tapes-and-glues | 200 X 20M High Temp Resistant Adhesive Tape
- `hotrc-ds-600-6ch-2-4ghz-radio-transmitter-controller` — PE | path: rc-car-bot-transmitters-receivers | HOTRC DS-600 6CH 2.4GHz Radio Transmitter Controller
- `imx219-77ir-camera-8-mp-ir-night-vision-camera` — PE | path: depth-camera | IMX219-77IR Camera, 8 MP, IR Night Vision Camera
- `rjh60f5-igbt-high-speed-power-switching` — PE | path: igbts | RJH60F5 IGBT High Speed Power Switching
- `1045-propellers-pair-10x4-5-cw-ccw` — PE | path: 8-inch-to-10-inch-propellers | 1045 Propellers Pair 10x4.5" CW+CCW
- `insulated-ring-terminal-rv2-6-16-14awg` — PE | path: lug-terminals | Insulated Ring Terminal RV2-6 16-14AWG
- `z-turn-lite-io-cape` — PE | path: (none) | Z-turn Lite IO Cape
- `6035-6x3-5-inch-2-vane-fixed-wing-for-airplane` — PE | path: 3-inch-to-7-inch-propellers | 6035 6x3.5 Inch 2-Vane Fixed-Wing for Airplane
- `imx219-160ir-camera-160-degree-fov-infrared-camera` — PE | path: arducam-cameras-and-accessories | IMX219-160IR Camera 160 Degree FOV, Infrared Camera
- `at24c32-iic-precision-rtc-real-time-clock` — PE | path: real-time-clock-rtc | AT24C32 IIC Precision RTC Real Time Clock
- `30-degree-fixed-mount-holder-for-gopro-camera` — PE | path: camera-gimbal | 30 Degree Fixed Mount Holder for Gopro Camera
- `steel-v-slot-gantry-plate-65x65mm-openbuilds` — PE | path: aluminum-extrusion-and-accessories | Steel V-Slot Gantry Plate 65x65mm – Openbuilds
- `dual-imx219-8mp-stereo-depth-vision-camera` — PE | path: depth-camera | Dual IMX219 8MP Stereo/Depth Vision Camera
- `fqa40n60-igbt-field-stop-600-v-40-a` — PE | path: igbts | FQA40N60 IGBT - Field Stop 600 V, 40 A
- `mt8870-dtmf-decoder` — NR | path: (none) | MT8870 DTMF Decoder
- `varistor-mov-14d220k-22vdc` — NR | path: Accessories | Varistor MOV-14D220K - 22VDC
- `mechanic-alcohol-plastic-liquid-antistatic-splash-proof-esd-fluid-dispenser-180ml` — NR | path: Accessories | MECHANIC Alcohol Plastic Liquid, Antistatic, Splash-proof ESD Fluid Dispenser
- `polyfuse-smd-1812-0-5a` — NR | path: Accessories | Polyfuse SMD 1812 0.5A
- `varistor-mov-10d471k` — NR | path: Accessories | Varistor MOV 10D471K
- `logic-level-converter` — NR | path: Accessories | Logic Level Converter
- `varistor-mov-14d390k-39vdc` — NR | path: Accessories | Varistor MOV-14D390K - 39VDC
- `frdm-k64f-freedom-development-platform-for-kinetis-k64-k63-and-k24-mcus` — NR | path: (none) | FRDM-K64F: Freedom Development Platform for Kinetis K64, K63, and K24 MCUs
- `dr9-female-serial-rs232-9-pin` — NR | path: Accessories | DR9 Female Serial RS232 9-pin
- `simcard-holder-6-pin-folding-type` — NR | path: Accessories | Simcard Holder 6 pin Folding type
- `sandisk-ultra-64gb-microsd-class-10` — NR | path: (none) | SanDisk Ultra 64GB MicroSD Class 10
- `dr9-male-serial-rs232-9-pin` — NR | path: Accessories | DR9 Male Serial RS232 9-pin
- `ptc-air-heater-12v-200w` — NR | path: Accessories | PTC Air Heater 12V 200W
- `electronic-component-storage-case-box-container` — NR | path: Accessories | Electronic Component Storage Case Box Container
- `practical-electronics-for-inventors-third-edition-paperback` — NR | path: (none) | Practical Electronics for Inventors, Third Edition [Paperback]
- `pic12f683-smd` — NR | path: (none) | PIC12F683 SMD
- `ptc-air-heater-220vac-200w` — NR | path: Accessories | PTC Air Heater 220VAC 200W
- `triangular-prism-for-teaching-light-spectrum-rainbow-pheno-40-40-40mm` — KT | path: (none) | Triangular Prism for Teaching Light Spectrum & Rainbow Pheno 40*40*40mm
- `mts-102-mini-6a-125vac-spdt-3-pin-2-position-on-on-toggle-switch` — KT | path: (none) | MTS-102 Mini 6A 125VAC SPDT 3 Pin 2 Position ON-ON Toggle Switch
- `kw12-3-limit-switch` — KT | path: (none) | KW12-3 Limit switch
- `black-rocker-on-off-switch-2-pin` — KT | path: (none) | Black Rocker On/Off Switch 2 Pin
- `dc3-5v-smart-electromagnetic-lock-4-line-type` — KT | path: (none) | DC3~5V Smart Electromagnetic Lock 4 Line Type
- `2-layer-components-storage-box-135-220-58mm-organizer-case` — KT | path: (none) | 2 Layer Components Storage Box 135×220×58mm Organizer Case
- `6045-6-4-5-black-propellers-pair-cw-ccw-for-drones` — KT | path: (none) | 6045 6×4.5" Black Propellers Pair CW & CCW for Drones
- `1045-propellers-pair-10x4-5-cw-ccw-for-rc-drones` — KT | path: (none) | 1045 Propellers Pair 10x4.5" CW & CCW for RC Drones
- `28mm-crocodile-clips-metal-alligator-clip-pair-black-red` — KT | path: (none) | 28mm Crocodile Clips | Metal Alligator Clip Pair (Black & Red)
- `alligator-clips-electrical-diy-test-leads-double-ended-crocodile-clip-pair` — KT | path: (none) | Alligator Clips Electrical DIY Test Leads – Double-Ended Crocodile Clip Pair
- `hot-melt-glue-stick-11mm` — KT | path: (none) | Hot Melt Glue Stick 11mm
- `alligator-clips-electrical-diy-test-leads-alligator-double-ended-crocodile-clips-10pcs-pack-of-10` — KT | path: (none) | Alligator Clips Electrical DIY Test Leads Alligator Double-ended (Pack of 10)
- `reed-switch-14mm` — KT | path: (none) | Reed Switch 14mm
- `metallic-magnetic-door-window-contact-reed-switch` — KT | path: (none) | Metallic Magnetic Door Window Contact Reed Switch
- `stlink-st-link-v2-debugger-emulator` — KT | path: (none) | STLINK ST-LINK V2 Debugger EMULATOR
- `3-rca-female-to-female-coupler-joiner` — UT | path: (none) | 3 RCA Female To Female Coupler Joiner
- `aerial-for-radio` — UT | path: (none) | Aerial for radio
- `airstar-extension-reel-25m` — UT | path: (none) | Airstar Extension reel 25m
- `android-tv-box-onn-16gb` — UT | path: (none) | Android tv box onn 16gb
- `dj-mixer-mixing-knob-cap-10pcs-pack-of-10` — UT | path: (none) | DJ Mixer Mixing knob cap 10PCS (Pack of 10)
- `fm-expander-88-108mhz-to-76-90mhz` — UT | path: (none) | FM Expander 88–108MHz to 76–90MHz
- `hdmi-video-wall-controller-2-2` — UT | path: (none) | HDMI Video Wall Controller 2×2
- `ka3525` — UT | path: (none) | KA3525
- `mibao-clear-epoxy-34ml` — UT | path: (none) | Mibao Clear Epoxy 34ml
- `mini-drawer-4-tier` — UT | path: (none) | Mini Drawer 4 tier
- `rocker-switch` — UT | path: (none) | Rocker switch
- `satellite-finder-digital` — UT | path: (none) | Satellite finder digital
- `sonar-decoder-reciever` — UT | path: (none) | Sonar decoder reciever
- `stk404-130` — UT | path: (none) | STK404-130
- `tv-guard` — UT | path: (none) | TV guard
- `universal-lnb` — UT | path: (none) | Universal LNB
- `usb-to-hdmi-video-capture-card` — UT | path: (none) | USB To HDMI video capture card
- `video-wall-controller-hdmi-3-3-video-processor` — UT | path: (none) | Video Wall Controller HDMI 3×3 Video Processor

## Boilerplate shortDesc discarded (1489 rows, per-source frequency ≥ 5)

## Pack detection (93)

PE 50 · NR 19 · KT 14 · UT 10

## Specs

| Source | Rows | Real specs | Fallback only | Real % |
| --- | --- | --- | --- | --- |
| PE | 4927 | 4702 | 225 | 95.4% |
| NR | 2022 | 1827 | 195 | 90.4% |
| KT | 651 | 621 | 30 | 95.4% |
| UT | 697 | 465 | 232 | 66.7% |
| **all** | **8297** | **7615** | **682** | **91.8%** |

Top spec labels:

- Voltage: 1441
- Order Code: 937
- Name: 928
- Tolerance: 857
- Size: 856
- Current: 829
- Product category: 682
- Package: 584
- Material: 526
- Weight: 523
- Power: 466
- Product Type: 446
- Dimensions: 411
- Operating Voltage: 401
- Color: 399

## Price preview (rule applied for preview only — stored prices are pre-rule)

Rule: > KSh 500 → ×1.30, else ×1.50, rounded cents.

| Bucket (post-rule) | Count |
| --- | --- |
| Zero | 1220 |
| ≤ KSh 500 | 3595 |
| > KSh 500 | 3482 |

Post-rule range: KSh 3.00 – KSh 1,105,000.00

## Availability

In stock 6333 · Out of stock 1964 · Unknown 0

## Outputs

- `data/seed-scraped.json` — 8297 rows, `stockQty: 10` on every row
- Prices in the JSON are pre-rule KSh; `sourcePriceCents` keeps the raw cents.
