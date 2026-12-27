# Matching-Protokoll

## Matching-Parameter

| Matching-Parameter | Einstellung |
| --- | --- |
| Matching-Methode | Propensity Score Matching |
| Gruppenindikator | group |
| Zu balancierende Variablen | age, bmi, sex |
| Methode zur Scoreberechnung | Logistische Regression |
| Matching-Algorithmus | Optimal Matching |
| Ersetzung bzw. Mehrfachverwendung der Kontrollen | Nein |
| Matching-Verhältnis | 1:2 |

# Matching-Ergebnisse

- **Prä-Matching: 4 Variablen, 2.000 Beobachtungen**
- **Post-Matching: 7 Variablen, 1.257 Beobachtungen**

| Variable | Prä: group=0 | Prä: group=1 | Prä: Differenz | Post: group=0 | Post: group=1 | Post: Differenz | Balance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| age | 53,2207 | 60,5232 | 0,6180 | 59,1272 | 60,5232 | 0,1181 | Nicht balanciert |
| bmi | 26,6911 | 27,6792 | 0,2366 | 27,4302 | 27,6792 | 0,0596 | Balanciert |
| sex | 0,4997 | 0,6134 | 0,1137 | 0,5871 | 0,6134 | 0,0263 | Balanciert |

PS: Propensity Score  
stetige Variablen: Mittelwert bzw. standardisierte Mittelwertsdifferenz (SMD)  
kategoriale Variablen: Anteile bzw. rohe Differenz in den Anteilen
