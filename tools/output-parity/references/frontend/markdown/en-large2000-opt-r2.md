# Matching protocol

## Matching parameters

| Matching parameters | Setting |
| --- | --- |
| Matching method | Propensity Score Matching |
| Group indicator | group |
| Variables to balance | age, bmi, sex |
| Method for score estimation | Logistic Regression |
| Matching algorithm | Optimal Matching |
| Replacement / reuse of controls | No |
| Matching ratio | 1:2 |

# Matching results

- **Pre-matching: 4 variables, 2,000 observations**
- **Post-matching: 7 variables, 1,257 observations**

| Variable | Pre: group=0 | Pre: group=1 | Pre: Difference | Post: group=0 | Post: group=1 | Post: Difference | Balance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| age | 53.2207 | 60.5232 | 0.6180 | 59.1272 | 60.5232 | 0.1181 | Not balanced |
| bmi | 26.6911 | 27.6792 | 0.2366 | 27.4302 | 27.6792 | 0.0596 | Balanced |
| sex | 0.4997 | 0.6134 | 0.1137 | 0.5871 | 0.6134 | 0.0263 | Balanced |

PS: propensity score  
continuous variables: mean or standardized mean difference (SMD)  
categorical variables: proportions or raw difference in proportions
