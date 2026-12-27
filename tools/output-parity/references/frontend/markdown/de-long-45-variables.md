# Matching-Protokoll

## Matching-Parameter

| Matching-Parameter | Einstellung |
| --- | --- |
| Matching-Methode | Propensity Score Matching |
| Gruppenindikator | treated |
| Zu balancierende Variablen | variable_01, variable_02, variable_03, variable_04, variable_05, variable_06, variable_07, variable_08, variable_09, variable_10, variable_11, variable_12, variable_13, variable_14, variable_15, variable_16, variable_17, variable_18, variable_19, variable_20, variable_21, variable_22, variable_23, variable_24, variable_25, variable_26, variable_27, variable_28, variable_29, variable_30, variable_31, variable_32, variable_33, variable_34, variable_35, variable_36, variable_37, variable_38, variable_39, variable_40, variable_41, variable_42, variable_43, variable_44, variable_45 |
| Methode zur Scoreberechnung | Logistische Regression |
| Matching-Algorithmus | Nearest Neighbor |
| Übereinstimmung des Propensity-Scores | ±0.25 |
| Ersetzung bzw. Mehrfachverwendung der Kontrollen | Ja |
| Matching-Verhältnis | 1:1 |

# Matching-Ergebnisse

- **Prä-Matching: 46 Variablen, 6.912 Beobachtungen**
- **Post-Matching: 49 Variablen, 2.400 Beobachtungen**

| Variable | Prä: treated=0 | Prä: treated=1 | Prä: Differenz | Post: treated=0 | Post: treated=1 | Post: Differenz | Balance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| variable_01 | 10,0000 | 9,5000 | -0,1000 | 10,0000 | 10,0100 | -0,0400 | Nicht balanciert |
| variable_02 | 11,2346 | 10,7000 | -0,0629 | 11,2300 | 11,2400 | -0,0187 | Balanciert |
| variable_03 | 12,4691 | 11,9000 | -0,0258 | 12,4600 | 12,4700 | 0,0026 | Balanciert |
| variable_04 | 13,7037 | 13,1000 | 0,0113 | 13,6900 | 13,7000 | 0,0239 | Nicht balanciert |
| variable_05 | 14,9383 | 14,3000 | 0,0484 | 14,9200 | 14,9300 | 0,0452 | Balanciert |
| variable_06 | 16,1728 | 15,5000 | 0,0855 | 16,1500 | 16,1600 | -0,0400 | Balanciert |
| variable_07 | 17,4074 | 16,7000 | 0,1226 | 17,3800 | 17,3900 | -0,0187 | Nicht balanciert |
| variable_08 | 18,6420 | 17,9000 | -0,1000 | 18,6100 | 18,6200 | 0,0026 | Balanciert |
| variable_09 | 19,8765 | 19,1000 | -0,0629 | 19,8400 | 19,8500 | 0,0239 | Balanciert |
| variable_10 | 21,1111 | 20,3000 | -0,0258 | 21,0700 | 21,0800 | 0,0452 | Nicht balanciert |
| variable_11 | 22,3457 | 21,5000 | 0,0113 | 22,3000 | 22,3100 | -0,0400 | Balanciert |
| variable_12 | 23,5802 | 22,7000 | 0,0484 | 23,5300 | 23,5400 | -0,0187 | Balanciert |
| variable_13 | 24,8148 | 23,9000 | 0,0855 | 24,7600 | 24,7700 | 0,0026 | Nicht balanciert |
| variable_14 | 26,0494 | 25,1000 | 0,1226 | 25,9900 | 26,0000 | 0,0239 | Balanciert |
| variable_15 | 27,2839 | 26,3000 | -0,1000 | 27,2200 | 27,2300 | 0,0452 | Balanciert |
| variable_16 | 28,5185 | 27,5000 | -0,0629 | 28,4500 | 28,4600 | -0,0400 | Nicht balanciert |
| variable_17 | 29,7531 | 28,7000 | -0,0258 | 29,6800 | 29,6900 | -0,0187 | Balanciert |
| variable_18 | 30,9876 | 29,9000 | 0,0113 | 30,9100 | 30,9200 | 0,0026 | Balanciert |
| variable_19 | 32,2222 | 31,1000 | 0,0484 | 32,1400 | 32,1500 | 0,0239 | Nicht balanciert |
| variable_20 | 33,4568 | 32,3000 | 0,0855 | 33,3700 | 33,3800 | 0,0452 | Balanciert |
| variable_21 | 34,6913 | 33,5000 | 0,1226 | 34,6000 | 34,6100 | -0,0400 | Balanciert |
| variable_22 | 35,9259 | 34,7000 | -0,1000 | 35,8300 | 35,8400 | -0,0187 | Nicht balanciert |
| variable_23 | 37,1605 | 35,9000 | -0,0629 | 37,0600 | 37,0700 | 0,0026 | Balanciert |
| variable_24 | 38,3950 | 37,1000 | -0,0258 | 38,2900 | 38,3000 | 0,0239 | Balanciert |
| variable_25 | 39,6296 | 38,3000 | 0,0113 | 39,5200 | 39,5300 | 0,0452 | Nicht balanciert |
| variable_26 | 40,8642 | 39,5000 | 0,0484 | 40,7500 | 40,7600 | -0,0400 | Balanciert |
| variable_27 | 42,0987 | 40,7000 | 0,0855 | 41,9800 | 41,9900 | -0,0187 | Balanciert |
| variable_28 | 43,3333 | 41,9000 | 0,1226 | 43,2100 | 43,2200 | 0,0026 | Nicht balanciert |
| variable_29 | 44,5679 | 43,1000 | -0,1000 | 44,4400 | 44,4500 | 0,0239 | Balanciert |
| variable_30 | 45,8024 | 44,3000 | -0,0629 | 45,6700 | 45,6800 | 0,0452 | Balanciert |
| variable_31 | 47,0370 | 45,5000 | -0,0258 | 46,9000 | 46,9100 | -0,0400 | Nicht balanciert |
| variable_32 | 48,2716 | 46,7000 | 0,0113 | 48,1300 | 48,1400 | -0,0187 | Balanciert |
| variable_33 | 49,5061 | 47,9000 | 0,0484 | 49,3600 | 49,3700 | 0,0026 | Balanciert |
| variable_34 | 50,7407 | 49,1000 | 0,0855 | 50,5900 | 50,6000 | 0,0239 | Nicht balanciert |
| variable_35 | 51,9753 | 50,3000 | 0,1226 | 51,8200 | 51,8300 | 0,0452 | Balanciert |
| variable_36 | 53,2098 | 51,5000 | -0,1000 | 53,0500 | 53,0600 | -0,0400 | Balanciert |
| variable_37 | 54,4444 | 52,7000 | -0,0629 | 54,2800 | 54,2900 | -0,0187 | Nicht balanciert |
| variable_38 | 55,6790 | 53,9000 | -0,0258 | 55,5100 | 55,5200 | 0,0026 | Balanciert |
| variable_39 | 56,9135 | 55,1000 | 0,0113 | 56,7400 | 56,7500 | 0,0239 | Balanciert |
| variable_40 | 58,1481 | 56,3000 | 0,0484 | 57,9700 | 57,9800 | 0,0452 | Nicht balanciert |
| variable_41 | 59,3827 | 57,5000 | 0,0855 | 59,2000 | 59,2100 | -0,0400 | Balanciert |
| variable_42 | 60,6172 | 58,7000 | 0,1226 | 60,4300 | 60,4400 | -0,0187 | Balanciert |
| variable_43 | 61,8518 | 59,9000 | -0,1000 | 61,6600 | 61,6700 | 0,0026 | Nicht balanciert |
| variable_44 | 63,0864 | 61,1000 | -0,0629 | 62,8900 | 62,9000 | 0,0239 | Balanciert |
| variable_45 | 64,3209 | 62,3000 | -0,0258 | 64,1200 | 64,1300 | 0,0452 | Balanciert |

PS: Propensity Score  
stetige Variablen: Mittelwert bzw. standardisierte Mittelwertsdifferenz (SMD)  
kategoriale Variablen: Anteile bzw. rohe Differenz in den Anteilen
