# Matching protocol

## Matching parameters

| Matching parameters | Setting |
| --- | --- |
| Matching method | Variable matching |
| Comparison groups | group |
| Matching variables | age, bmi |
| Matching tolerance | age: ±0, bmi: ±0.3 |
| Matching ratio | 1:1 |

# Matching results

- **Pre-matching: 3 variables, 60 observations**
- **Post-matching: 5 variables, 60 observations**

| Variable | Pre: group=0 | Pre: group=1 | Pre: Difference | Post: group=0 | Post: group=1 | Post: Difference | Balance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| age | 39.5000 | 39.5000 | 0.0000 | 39.5000 | 39.5000 | 0.0000 | Balanced |
| bmi | 23.2500 | 23.3500 | 0.1151 | 23.2500 | 23.3500 | 0.1151 | Not balanced |

PS: propensity score  
continuous variables: mean or standardized mean difference (SMD)  
categorical variables: proportions or raw difference in proportions
