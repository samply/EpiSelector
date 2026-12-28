# Matching-Protokoll

## Matching-Parameter

| Matching-Parameter | Einstellung |
| --- | --- |
| Matching-Methode | Propensity Score Matching |
| Gruppenindikator | group |
| Zu balancierende Variablen | age, bmi |
| Methode zur Scoreberechnung | Logistische Regression |
| Matching-Algorithmus | Nearest Neighbor |
| Übereinstimmung des Propensity-Scores | ±1 |
| Ersetzung bzw. Mehrfachverwendung der Kontrollen | Nein |
| Matching-Verhältnis | 1:1 |

# Matching-Ergebnisse

- **Prä-Matching: 3 Variablen, 60 Beobachtungen**
- **Post-Matching: 6 Variablen, 60 Beobachtungen**

| Variable | Prä: group=0 | Prä: group=1 | Prä: Differenz | Post: group=0 | Post: group=1 | Post: Differenz | Balance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| age | 39,5000 | 39,5000 | 0,0000 | 39,5000 | 39,5000 | 0,0000 | Balanciert |
| bmi | 23,2500 | 23,3500 | 0,1151 | 23,2500 | 23,3500 | 0,1151 | Nicht balanciert |

PS: Propensity Score  
stetige Variablen: Mittelwert bzw. standardisierte Mittelwertsdifferenz (SMD)  
kategoriale Variablen: Anteile bzw. rohe Differenz in den Anteilen
