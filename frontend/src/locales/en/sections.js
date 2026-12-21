import * as React from 'react';
import Typography from '@mui/material/Typography';

// English long-content sections; mirrors de/sections.js (parity test enforces it).
const externalLink = {
    target: '_blank',
    rel: 'noopener noreferrer',
};

export const infoBoxSections = {
    home: {
        overview: (
            <div>
                The <strong>observational study assistant "EpiSelector"</strong> supports researchers of all
                experience levels and areas of expertise, in selecting and forming suitable comparison groups. These
                comparison groups typically consist of groups of individual patients. EpiSelector’s primary focus is
                assisting with the application of matching methods, which assign similar observations. Thus, valid
                comparison groups can thus be selected and matched in a reproducible and time-saving manner, even in
                large datasets. Although EpiSelector was created with the greatest care, we assume no liability.
                <br/><br/>
                <strong>Why Matching?</strong> <br/>
                <strong>Matching methods</strong> are typically applied in <strong>two types of settings</strong>: <br/>
                <ol>
                    <li>When outcome data are not yet available, matching is used to select individuals for
                        follow-up. This is particularly important for studies where outcome data cannot be collected
                        for the entire comparison group for cost reasons.</li>
                    <li>All outcome data are already available, and the goal of matching is to reduce biases that
                        could result from differences (e.g., in age) between comparison groups when estimating the
                        treatment effect.</li>
                </ol>
                (Stuart 2010 <a href="https://doi.org/10.1214%2F09-STS313" {...externalLink}>https://doi.org/10.1214%2F09-STS313</a>)
            </div>
        ),
        glossary: (
            <div>
                Matching is a technique in which patients with and without an outcome of interest (in case-control
                studies), or patients with and without an exposure of interest (in cohort studies), are selected so
                that they have the same or similar distributions of certain characteristics. This technique is used
                to increase the statistical efficiency and cost efficiency of studies (Iwagami et al. 2022 <a href="https://doi.org/10.37737/ace.22005" {...externalLink}>https://doi.org/10.37737/ace.22005</a>; Stuart et al. 2010 <a href="https://doi.org/10.1214%2F09-STS313" {...externalLink}>https://doi.org/10.1214%2F09-STS313</a>).
            </div>
        ),
        tips: (
            <div>
                Before starting the EpiSelector, please read and confirm the following notice by clicking the "Start"
                button.
                <br/><br/>
                <strong>Please note the following:</strong>
                <ul>
                    <li>Your data must be in CSV format. The variables must be in the columns, and the observations
                        must be in the rows.</li>
                    <li>EpiSelector does not perform data preparation or handle missing data. Users are responsible
                        for assessing missingness and choosing an appropriate strategy, such as multiple imputation
                        or complete-case analysis, as this may affect bias, sample size, and generalizability (<a href="https://doi.org/10.1093/ije/dyz032" {...externalLink}>Hughes et al. 2019</a>; <a href="https://doi.org/10.1136/bmj.b2393" {...externalLink}>Sterne et al. 2009</a>; <a href="https://doi.org/10.1002/sim.3944" {...externalLink}>White et al. 2010</a>).</li>
                    <li>EpiSelector supports the complete matching process, but not the preliminary data analysis
                        required to identify control variables, the balance of which between treated and untreated
                        groups is the goal of the matching process.</li>
                    <li>EpiSelector supports the selection of comparison groups but does not perform subsequent
                        statistical analyses. Users are responsible for applying analytical methods appropriate to
                        the matching design (e.g., 1:n matching, matching with replacement, matching sets, matching
                        weights, and dependencies between observations); failure to account for these
                        characteristics may lead to inaccurate standard errors and statistical inference (<a href="https://doi.org/10.1111/j.1468-0262.2006.00655.x" {...externalLink}>Abadie et al. 2006</a>; <a href="https://doi.org/10.1080/01621459.2020.1840383" {...externalLink}>Abadie et al. 2022</a>; <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>Austin 2011</a>; <a href="https://doi.org/10.1002/sim.8502" {...externalLink}>Austin et al. 2020</a>; <a href="https://stat.ethz.ch/CRAN/web/packages/MatchIt/vignettes/estimating-effects.html" {...externalLink}>Greifer 2026</a>; <a href="https://doi.org/10.1002/sim.4200" {...externalLink}>Austin 2011</a>).</li>
                    <li>If you have saved matching templates from previous matching sessions, you can reuse and
                        select one of these matching templates with your specific matching settings and apply it to
                        this current session's matching process. To do so, select your matching template and click
                        Start.</li>
                </ul>
            </div>
        ),
    },
    dataSource: {
        overview: (
            <div>
                It is possible to upload data stored locally on your computer, or data available in the DRE (Digital
                Research Environment), and process them with the EpiSelector.
            </div>
        ),
        glossary: null,
        tips: (
            <div>
                Choose a <strong>data source</strong> from which you would like to upload your observations. You can
                either upload your data locally from your device or from the Digital Research Environment (DRE).
                <br/>
                To upload from the DRE, you must already be registered there.
                <br/>
                Please note that your data must be in CSV format, with variables arranged in columns and observations
                in rows.
                <br/>
                EpiSelector does not perform data preparation or handle missing data. Users are responsible for
                assessing missingness and choosing an appropriate strategy, such as multiple imputation or
                complete-case analysis, as this may affect bias, sample size, and generalizability (<a href="https://doi.org/10.1093/ije/dyz032" {...externalLink}>Hughes et al. 2019</a>; <a href="https://doi.org/10.1136/bmj.b2393" {...externalLink}>Sterne et al. 2009</a>; <a href="https://doi.org/10.1002/sim.3944" {...externalLink}>White et al. 2010</a>).
            </div>
        ),
    },
    uploadData: {
        overview: (
            <div>
                In this step, the CSV file is uploaded, with the data from which comparison groups will be formed,
                i.e., a matching will be carried out.
            </div>
        ),
        glossary: null,
        tips: (
            <div>
                Upload your CSV file here. <br/>
                You have two options:
                <ul>
                    <li>Drag and drop your CSV file from the file explorer into the designated upload area, OR</li>
                    <li>Click on the designated upload area to open the file explorer automatically. Then select the
                        CSV file you wish to use for the matching process.</li>
                </ul>
            </div>
        ),
    },
    matchingMethod: {
        overview: (
            <div>
                <strong>Variable matching:</strong><br/>
                If the comparison groups are to correspond exactly with respect to a specific measurement (e.g.,
                age), and pairs are to be formed consisting of one patient from each comparison group, then exact
                matching e.g., on age with a 1:1 matching ratio is applied. In this case, for example, a 75-year-old
                individual from one comparison group is matched with a 75-year-old individual from the other group,
                thereby forming pairs of two individuals who are exactly the same age. It is possible to specify a
                tolerance range, e.g., ±3 years, which allows a 75-year-old individual to be matched with someone
                aged between 72 and 78. Such a tolerance range generally serves to enable the formation of pairs
                with sufficient similarity when strict exact matching yields too few pairs. This can already become
                necessary if age is recorded not only in years but also by month and day, because in that case,
                exact age matching would only produce pairs of patients who are identical in age down to the very
                day. Variable matching may also be conducted across several variables. In practice, age is often
                combined with sex as additional matching criteria.
                <br/><br/>
                <strong>Propensity Score Matching</strong><br/>
                All covariates that need to be balanced between the treatment and control groups, because they act
                as potential confounders, are summarized into a single propensity score for each subject and then
                used for matching. The propensity score enables the design and analysis of a non-randomized
                observational study in a way that mimics certain key features of a randomized controlled trial
                (Austin 2011 DOI: <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>10.1080/00273171.2011.568786</a>). A major advantage of the propensity score is dimensionality reduction: instead of matching on
                several covariates separately, these covariates are reduced into one single score that characterizes
                a participant (Zhao 2021 <a href="http://dx.doi.org/10.21037/at" {...externalLink}>http://dx.doi.org/10.21037/at</a>).
            </div>
        ),
        glossary: (
            <div>
                <strong>Variable matching</strong> is a method in which individuals from the treatment group and the
                comparison group are paired using identical values of predefined covariates (Zhao 2021 <a href="http://dx.doi.org/10.21037/at" {...externalLink}>http://dx.doi.org/10.21037/at</a>).
                <br/><br/>
                The <strong>propensity score</strong> is the probability of receiving treatment, given the observed
                baseline characteristics. As a balancing score, it ensures that, after matching based on the
                propensity score, the distribution of the observed covariates included in its calculation will be
                similar between the treatment and comparison groups (Austin 2011 DOI: <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>10.1080/00273171.2011.568786</a>).
            </div>
        ),
        tips: (
            <div>
                <strong>Variable matching</strong> is suitable when only a few covariates influence treatment
                assignment. As the number of covariates increases, the number of possible exact matches grows
                exponentially, even when all covariates are binary, often resulting in poor matching quality (Zhao
                2021 <a href="http://dx.doi.org/10.21037/at" {...externalLink}>http://dx.doi.org/10.21037/at</a>). In such cases, <strong>propensity score matching</strong> is the more
                appropriate method.
            </div>
        ),
    },
    matchingVariables: {
        overview: (
            <div>
                The matching variables are intended to balance differences between the comparison groups as
                effectively as possible in order to reduce potential biases in the analyses. Typical matching
                variables include, for example, age, sex, and general health status, as well as pre-existing
                conditions.
            </div>
        ),
        glossary: (
            <div>
                <strong>Matching variables</strong> are the characteristics or factors used in the matching process
                to form similar pairs or comparison groups.
            </div>
        ),
        tips: (
            <div>
                The <strong>selection of matching variables</strong> should be based on theoretical considerations
                and expert knowledge to ensure that all relevant determinants are taken into account. Matching
                variables should be regarded as <strong>key determinants of treatment assignment</strong>.
                <br/>
                You may select multiple variables on which treated and untreated individuals are to be matched.
                However, keep in mind that the more variables you include, and the more categories these variables
                have, the harder it becomes to achieve balance between comparison groups. Metric variables (e.g.,
                age, specific medical parameters) are therefore only suitable for this matching method if a
                corresponding <strong>matching tolerance (caliper)</strong> is specified.
            </div>
        ),
    },
    matchingTolerances: {
        overview: (
            <div>
                The matching tolerance allows, for example, age matching to be performed even when no exact matches
                with respect to age are available, or when such exact matches are rare. For instance, if a tolerance
                of ±5 years is specified, a 70-year-old individual may be matched with a 75-year-old individual.
            </div>
        ),
        glossary: (
            <div>
                The <strong>matching tolerance (caliper width)</strong> defines what counts as an exact match (<a href="https://cran.r-project.org/web/packages/MatchIt/MatchIt.pdf" {...externalLink}>https://cran.r-project.org/web/packages/MatchIt/MatchIt.pdf</a>).
            </div>
        ),
        // The EN branch repeats the matching-variables tips here (copy-paste error); this is the German text translated.
        tips: (
            <div>
                Specifying a matching tolerance is particularly useful when exact agreement on the confounder
                (e.g., age) would yield too few matched pairs.
            </div>
        ),
    },
    variableGroupIndicator: {
        overview: (
            <div>
                In order to perform matching, the groups from which individuals will be selected must first be
                defined. The variable that distinguishes between the two groups must be binary and is referred to as
                the group indicator.
            </div>
        ),
        glossary: (
            <div>
                The <strong>group indicator</strong> is the variable that determines whether an individual belongs
                to the treatment group or to the comparison group.
            </div>
        ),
        tips: (
            <div>
                Only one variable can be chosen here as the <strong>group indicator</strong>, since this variable
                defines whether an individual belongs to the treatment group or to the comparison group.
            </div>
        ),
    },
    groupIndicator: {
        overview: (
            <div>
                To calculate the propensity score, you must define the dependent variable. This variable is binary
                and distinguishes between treated and untreated individuals. Typically, it contains information on
                treatment assignment, for example, whether a patient received a specific therapy or not. Note: The
                propensity score is estimated with a regression method that uses a target variable; the group
                indicator selected here corresponds to this target variable of the propensity score.
            </div>
        ),
        glossary: (
            <div>
                The <strong>target variable of the propensity score</strong> is the dependent binary variable used
                in the model to calculate the propensity score. It indicates whether an individual belongs to the
                treatment group or the comparison group. This target variable is used to estimate the probability
                that each patient receives the treatment—that is, the individual propensity score.
            </div>
        ),
        tips: (
            <div>
                Select the variable here that contains the information on whether a patient received a treatment or
                not. In the propensity score model, this variable serves as the dependent variable. <strong>Only a
                single binary variable can be chosen.</strong>
            </div>
        ),
    },
    covariates: {
        overview: (
            <div>
                It is important to include all variables in the matching process that are known to be related both
                to treatment assignment and to the outcome. This requirement ensures that the assumption of
                ignorable treatment assignment is met. The decision on which covariates to include follows the
                principle of strict ignorability. In other words, matching methods and most non-experimental study
                designs rely on the <strong>assumption that, conditional on the observed covariates, there are no
                unobserved differences between the comparison groups</strong>. (Rubin et al. 1996 <a href="https://doi.org/10.2307/2533160" {...externalLink}>https://doi.org/10.2307/2533160</a>; Stuart et al. 2010 <a href="https://doi.org/10.1214%2F09-STS313" {...externalLink}>https://doi.org/10.1214%2F09-STS313</a>)
            </div>
        ),
        // The EN branch cites Pufulete et al. 2022 here additionally; dropped pending semantic-parity review.
        glossary: (
            <div>
                Control variables are variables collected as part of a study that are neither the outcome nor the
                exposure of interest (Inacio 2015 <a href="https://doi.org/10.1007/s11999-015-4239-4" {...externalLink}>https://doi.org/10.1007/s11999-015-4239-4</a>; Caliendo et al. 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>).
            </div>
        ),
        tips: (
            <div>
                Select the variables here that will be included in the calculation of the propensity score. These
                variables are used to balance the treatment and comparison groups through matching. Multiple
                variables may be selected.
            </div>
        ),
    },
    scoreMethod: {
        overview: (
            <div>
                Several approaches exist for calculating the propensity score. The current version of EpiSelector
                offers the most common method, which is calculation via logistic regression. Future versions will
                also include the option of estimating the propensity score using machine learning methods (Caliendo
                et al. 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>; Inacio 2015 <a href="https://doi.org/10.1007/s11999-015-4239-4" {...externalLink}>https://doi.org/10.1007/s11999-015-4239-4</a>).
            </div>
        ),
        glossary: (
            <div>
                The <strong>propensity score</strong> is calculated by fitting a <strong>logistic regression
                model</strong> with treatment assignment as the dependent variable. The logistic regression model
                estimates the probability of a dependent variable based on a set of independent variables. This is
                the most widely used method for calculating the propensity score (Inacio et al. 2015 <a href="https://doi.org/10.1007/s11999-015-4239-4" {...externalLink}>https://doi.org/10.1007/s11999-015-4239-4</a>; Rubin et al. 1996 <a href="https://doi.org/10.2307/2533160" {...externalLink}>https://doi.org/10.2307/2533160</a>; Austin 2011 <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>https://doi.org/10.1080/00273171.2011.568786</a>).
            </div>
        ),
        tips: (
            <div>
                Presently, the propensity score can only be calculated using logistic regression. Machine learning
                methods will be offered in a future version.
            </div>
        ),
    },
    matchingAlgorithm: {
        overview: (
            <div>
                <strong>Propensity score matching estimators</strong> differ not only in the choice of <strong>matching
                algorithm</strong> used to match treated and untreated individuals, but also in the specification of
                the <strong>caliper</strong>, the <strong>matching ratio</strong>, and the <strong>potential reuse
                of a control unit</strong> (Caliendo et al. 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>).
            </div>
        ),
        glossary: (
            <div>
                <strong>Nearest Neighbor Matching (NNM):</strong> In its simplest form, 1:1 nearest neighbor
                matching selects, for each treated individual i in a given order, the untreated individual with the
                smallest distance to individual i. (Stuart et al 2010 <a href="https://doi.org/10.1214/09-STS313" {...externalLink}>10.1214/09-STS313</a>; Rubin 1973 <a href="https://doi.org/10.2307/2529684" {...externalLink}>https://doi.org/10.2307/2529684</a>) <strong>Optimal Matching (OM)</strong> finds the closest pairing of individuals subject to certain
                requirements or constraints on covariate balance (Rosenbaum 2020 <a href="https://dx.doi.org/10.1146/annurev-statistics-031219-041058" {...externalLink}>https://dx.doi.org/10.1146/annurev-statistics-031219-041058</a>). Optimal matching avoids the problem that the order in which treated subjects are matched
                affects the quality of the matches: it considers all matches jointly when selecting each individual
                match and minimizes a global distance measure (Rubin et al 1996 <a href="https://doi.org/10.2307/2533160" {...externalLink}>https://doi.org/10.2307/2533160</a>) (Stuart et al 2010 <a href="https://doi.org/10.1214%2F09-STS313" {...externalLink}>https://doi.org/10.1214%2F09-STS313</a>)
            </div>
        ),
        tips: (
            <div>
                <strong>Matching with replacement</strong> involves a trade-off between bias and variance. Allowing
                replacement improves the average quality of matches and reduces bias. This approach is particularly
                useful when the distribution of propensity scores differs substantially between the treatment and
                comparison groups (Caliendo 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>; Iwagami et al. 2022 <a href="https://doi.org/10.37737/ace.22005" {...externalLink}>https://doi.org/10.37737/ace.22005</a>).
            </div>
        ),
    },
    caliper: {
        overview: (
            <div>
                In this step, you determine <strong>how similar</strong> the propensity scores of a treated and an
                untreated individual must be in order to form a match. For example, with a <strong>caliper</strong>
                of 0, treated and untreated individuals are only matched if their propensity scores are identical.
                The smaller the caliper, the fewer suitable pairs can be found. This can become a limiting factor,
                especially in studies with small sample sizes, as it may result in too few matched pairs being
                available.
            </div>
        ),
        glossary: (
            <div>
                If the distribution of propensity scores differs greatly between the treatment and comparison
                groups, the distance between the propensity scores of a matched pair may be very large. In such
                cases, it is advisable to apply a caliper during the matching process. With a caliper, each treated
                case can only be matched to controls whose propensity scores fall within a defined range. If no
                suitable untreated individual is found within this range, the treated individual should be excluded
                from the analysis (Zhao 2021 <a href="http://dx.doi.org/10.21037/atm-20-3998" {...externalLink}>http://dx.doi.org/10.21037/atm-20-3998</a>).
            </div>
        ),
        tips: (
            <div>
                In Nearest Neighbor Matching (NNM), there is a risk of poor matches when the nearest neighbor is far
                away. This can be avoided by setting a tolerance threshold, known as a caliper, for the maximum
                allowed propensity score distance. Using a caliper helps prevent poor matches and improves overall
                matching quality (Caliendo 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>).
                <br/>
                Although there is no universal gold standard for maximum acceptable differences, a simulation study
                by Austin suggested a caliper width of 0.2 (Austin 2011 <a href="https://doi.org/10.1002/pst.433" {...externalLink}>https://doi.org/10.1002/pst.433</a>). We recommend:
                <ol>
                    <li>If matching performance is poor (e.g., some covariates remain imbalanced), use a narrower
                        caliper width.</li>
                    <li>If matching is successful but the number of matched pairs is too small, consider widening
                        the caliper (Zhao et al. 2021 <a href="https://doi.org/10.21037/atm-20-3998" {...externalLink}>https://doi.org/10.21037/atm-20-3998</a>).</li>
                </ol>
            </div>
        ),
    },
    matchingRatio: {
        overview: (
            <div>
                This step specifies the <strong>ratio</strong> of treated to untreated individuals—for example,
                whether each treated person should be matched with one untreated person or with several untreated
                individuals.
            </div>
        ),
        glossary: (
            <div>
                The <strong>matching ratio</strong> specifies how many untreated individuals are matched to each
                treated individual.
            </div>
        ),
        tips: (
            <div>
                Here you define the <strong>ratio of treated to untreated individuals</strong> for the matching
                process. It is possible that a treated individual cannot be matched with the full number of
                untreated individuals specified. For example, in a case–control study with a 1:4 matching factor,
                some cases may be matched with fewer than four controls. However, it is not necessary to exclude
                such pairs: as long as the analysis accounts for the varying matching factors, by stratifying
                matched datasets of cases and controls, the estimates remain unbiased. Mixing pairs with different
                matching ratios does not distort the treatment effect, provided appropriate adjustment is applied
                (Iwagami et al. 2022 <a href="https://doi.org/10.37737/ace.22005" {...externalLink}>https://doi.org/10.37737/ace.22005</a>).
            </div>
        ),
    },
    matchingResults: {
        overview: (
            <div>
                At the end of the matching process, the dataset is described with respect to a <strong>pre-post-matching
                comparison</strong>, including the number of variables, observations, and the counts of treated and
                untreated individuals. <strong>First</strong>, <strong>a table</strong> is provided that
                illustrates <strong>how and whether</strong> the matching process has adjusted the <strong>mean
                values or the standardized mean difference (for continuous variables)</strong> and the <strong>proportions
                or the raw proportion difference (for categorical variables)</strong> between the comparison groups
                with regard to the variables to be balanced. <strong>Second</strong>, the balance of the control
                variables is illustrated using <strong>graphical elements</strong>. <strong>Boxplots</strong> are
                employed for continuous variables, while <strong>mirrored histograms</strong> are used for
                categorical variables to visually demonstrate the balance achieved through matching.
            </div>
        ),
        glossary: null,
        tips: (
            <div>
                Here you receive both <strong>tabular and graphical summaries of your matching results</strong>,
                allowing you to check the balance of the covariates you selected.
            </div>
        ),
    },
    dataExport: {
        overview: (
            <div>
                At this stage, you can save the <strong>matched data</strong> for further analyses, download the <strong>matching
                protocol</strong> for use in publications, and store the <strong>matching template</strong> for
                future matching procedures.
            </div>
        ),
        glossary: null,
        tips: (
            <div>
                Here you can <strong>locally save</strong> the following items:
                <ol>
                    <li><strong>Matching protocol:</strong> The matching protocol includes descriptions of both the
                        original and matched datasets. It also documents all specifications made during the matching
                        process and provides information on balance between treatment and comparison groups,
                        including visual graphs of the matching results.</li>
                    <li><strong>Matched dataset:</strong> The matched dataset contains only the matched pairs.
                        Individuals from the treatment group without a suitable control, and control individuals not
                        required for matching, are excluded.</li>
                    <li><strong>Matching template:</strong> Optionally, you can save the input settings from the
                        matching process as a matching template for future matching sessions.</li>
                </ol>
                EpiSelector supports the selection of comparison groups but does not perform subsequent statistical
                analyses. Users are responsible for applying analytical methods appropriate to the matching design
                (e.g., 1:n matching, matching with replacement, matching sets, matching weights, and dependencies
                between observations); failure to account for these characteristics may lead to inaccurate standard
                errors and statistical inference (<a href="https://doi.org/10.1111/j.1468-0262.2006.00655.x" {...externalLink}>Abadie et al. 2006</a>; <a href="https://doi.org/10.1080/01621459.2020.1840383" {...externalLink}>Abadie et al. 2022</a>; <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>Austin 2011</a>; <a href="https://doi.org/10.1002/sim.8502" {...externalLink}>Austin et al. 2020</a>; <a href="https://stat.ethz.ch/CRAN/web/packages/MatchIt/vignettes/estimating-effects.html" {...externalLink}>Greifer 2026</a>; <a href="https://doi.org/10.1002/sim.4200" {...externalLink}>Austin 2011</a>).
            </div>
        ),
    },
};

export const mainpageSections = {
    disclaimer: {
        body: (
            <div>
                This observational study assistant was created with the greatest possible care. However, the
                provider of this application accepts no liability for the correctness and currency of the matching
                procedures provided or the associated content and information. Use of this application is at your
                own risk and does not replace consulting a statistician or epidemiologist.
                <br/><br/>
                The study assistant is based on the free and openly available software R (R Core Team, 2022) and R
                packages. Matching is performed with the “MatchIt” package (Ho, 2011), covariate balance is
                assessed with the “cobalt” package (Greifer, 2022), and graphics are created with the “ggplot2”
                package.
                <br/><br/>
                EpiSelector does not perform data preparation or handle missing data. Users are responsible for
                assessing missingness and choosing an appropriate strategy, such as multiple imputation or
                complete-case analysis, as this may affect bias, sample size, and generalizability (<a href="https://doi.org/10.1093/ije/dyz032" {...externalLink}>Hughes et al. 2019</a>; <a href="https://doi.org/10.1136/bmj.b2393" {...externalLink}>Sterne et al. 2009</a>; <a href="https://doi.org/10.1002/sim.3944" {...externalLink}>White et al. 2010</a>).
                <br/><br/>
                EpiSelector supports the selection of comparison groups but does not perform subsequent statistical
                analyses. Users are responsible for applying analytical methods appropriate to the matching design
                (e.g., 1:n matching, matching with replacement, matching sets, matching weights, and dependencies
                between observations); failure to account for these characteristics may lead to inaccurate standard
                errors and statistical inference (<a href="https://doi.org/10.1111/j.1468-0262.2006.00655.x" {...externalLink}>Abadie et al. 2006</a>; <a href="https://doi.org/10.1080/01621459.2020.1840383" {...externalLink}>Abadie et al. 2022</a>; <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>Austin 2011</a>; <a href="https://doi.org/10.1002/sim.8502" {...externalLink}>Austin et al. 2020</a>; <a href="https://stat.ethz.ch/CRAN/web/packages/MatchIt/vignettes/estimating-effects.html" {...externalLink}>Greifer 2026</a>; <a href="https://doi.org/10.1002/sim.4200" {...externalLink}>Austin 2011</a>).
            </div>
        ),
        citations: (
            <>
                <Typography textAlign={"justify"} fontSize={"x-small"} gutterBottom>
                    Daniel E. Ho, Kosuke Imai, Gary King, Elizabeth A. Stuart (2011). MatchIt: Nonparametric
                    Preprocessing for Parametric Causal Inference. Journal of Statistical Software, Vol. 42,
                    No. 8, pp. 1-28.
                    <a href="https://doi.org/10.18637/jss.v042.i08" {...externalLink}>https://doi.org/10.18637/jss.v042.i08</a>
                </Typography>
                <Typography textAlign={"justify"} fontSize={"x-small"}>Greifer N (2022). _cobalt: Covariate
                    Balance Tables and Plots_. R package version 4.4.0,
                    <a href="https://CRAN.R-project.org/package=cobalt" {...externalLink}>https://CRAN.R-project.org/package=cobalt</a></Typography>
                <Typography textAlign={"justify"} fontSize={"x-small"}> H. Wickham. ggplot2: Elegant
                    Graphics for Data Analysis. Springer-Verlag New York, 2016.
                    <a href="https://ggplot2.tidyverse.org/" {...externalLink}>https://ggplot2.tidyverse.org/</a></Typography>
                <Typography textAlign={"justify"} fontSize={"x-small"}> R Core Team (2022). R: A language
                    and environment for statistical computing. R Foundation for Statistical Computing,
                    Vienna, Austria.
                    <a href="https://www.R-project.org/" {...externalLink}>https://www.R-project.org/</a></Typography>
            </>
        ),
    },
};
