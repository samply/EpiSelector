import * as React from 'react';
import Typography from '@mui/material/Typography';

// German long-content sections; en/sections.js must mirror every section ID and markup target (parity test enforces it).
const externalLink = {
    target: '_blank',
    rel: 'noopener noreferrer',
};

export const infoBoxSections = {
    home: {
        overview: (
            <div>
                Der <strong>Beobachtungsstudienassistent "EpiSelector" </strong>
                unterstützt Forschende unabhängig von ihrer Erfahrung und Expertise bei der Auswahl und Bildung von
                geeigneten Vergleichsgruppen. Die Vergleichsgruppen bestehen dabei in der Regel aus Gruppen von
                einzelnen Patienten. Der besondere Schwerpunkt des EpiSelectors liegt in der Unterstützung bei der
                Anwendung von Verfahren zur Zuordnung ähnlicher Beobachtungen (dem sog. Matching). Auch in großen
                Datenbeständen können so valide Vergleichsgruppen reproduzierbar und zeitsparend selektiert und
                gematcht werden. Auch wenn der EpiSelector mit größter Sorgfalt erstellt wurde, übernehmen wir keine
                Gewähr.
                <br/><br/>
                <strong>Warum Matching?</strong> <br/>
                <strong>Matching-Methoden</strong> werden üblicherweise in <strong>zwei Arten von Settings</strong> eingesetzt: <br/>
                <ol>
                    <li>Die Outcome-Daten sind noch nicht verfügbar und das Matching wird zur Auswahl der Personen für
                        die Nachuntersuchung verwendet. Dies ist besonders wichtig für Studien, bei denen aus
                        Kostengründen keine Outcome-Daten für die gesamte Vergleichsgruppe erhoben werden können.</li>
                    <li>Es liegen bereits alle Outcome-Daten vor, und das Ziel des Matchings besteht darin,
                        Verzerrungen, die aus Unterschieden, z. B. im Alter, zwischen den Vergleichsgruppen
                        resultieren könnten, bei der Schätzung des Behandlungseffekts zu verringern.</li>
                </ol>
                (Stuart 2010 <a href="https://doi.org/10.1214%2F09-STS313" {...externalLink}>https://doi.org/10.1214%2F09-STS313</a>)
            </div>
        ),
        glossary: (
            <div>
                Matching ist eine Technik, bei der Patienten mit und ohne ein interessierendes Outcome (in
                Fall-Kontroll-Studien) oder Patienten mit und ohne interessierende Exposition (in Kohortenstudien) so
                ausgewählt werden, dass sie die gleiche oder ähnliche Verteilungen bestimmter Merkmale aufweisen.
                Diese Technik wird eingesetzt, um die statistische Effizienz und die Kosteneffizienz von Studien zu
                erhöhen (Iwagami et al. 2022 <a href="https://doi.org/10.37737/ace.22005" {...externalLink}>https://doi.org/10.37737/ace.22005</a>; Stuart et al. 2010 <a href="https://doi.org/10.1214%2F09-STS313" {...externalLink}>https://doi.org/10.1214%2F09-STS313</a>).
            </div>
        ),
        tips: (
            <div>
                Bevor Sie den EpiSelector mit einem Klick auf den „Start“-Button starten, lesen und bestätigen Sie
                bitte den Hinweis.
                <br/><br/>
                <strong>Bitte beachten Sie Folgendes:</strong>
                <ul>
                    <li>Ihre Daten müssen im csv-Format vorliegen. Die Variablen müssen sich in den Spalten, die
                        Beobachtungen in den Zeilen befinden.</li>
                    <li>EpiSelector führt keine Datenaufbereitung oder Behandlung fehlender Daten durch. Nutzer sind
                        dafür verantwortlich, das Ausmaß fehlender Daten zu beurteilen und eine geeignete Strategie,
                        wie beispielsweise multiple Imputation oder Complete-Case-Analyse, zu wählen, da dies
                        Verzerrungen, die Stichprobengröße und die Generalisierbarkeit der Ergebnisse beeinflussen
                        kann (<a href="https://doi.org/10.1093/ije/dyz032" {...externalLink}>Hughes et al. 2019</a>; <a href="https://doi.org/10.1136/bmj.b2393" {...externalLink}>Sterne et al. 2009</a>; <a href="https://doi.org/10.1002/sim.3944" {...externalLink}>White et al. 2010</a>).</li>
                    <li>Der EpiSelector unterstützt den vollständigen Matching-Prozess, nicht jedoch die vorangehende
                        Datenanalyse zur Identifikation der Kontrollvariablen, deren Ausgeglichenheit zwischen
                        Behandelten und Nichtbehandelten Ziel des Matchings ist.</li>
                    <li>EpiSelector unterstützt die Auswahl von Vergleichsgruppen, führt jedoch keine anschließenden
                        statistischen Analysen durch. Nutzer sind dafür verantwortlich, Analysemethoden anzuwenden,
                        die für das jeweilige Matching-Design geeignet sind (z. B. 1:n Matching, Matching mit
                        Zurücklegen, Matching-Sets, Matching-Gewichte und Abhängigkeiten zwischen Beobachtungen).
                        Werden diese Eigenschaften nicht angemessen berücksichtigt, kann dies zu ungenauen
                        Standardfehlern und fehlerhaften statistischen Schlussfolgerungen führen (<a href="https://doi.org/10.1111/j.1468-0262.2006.00655.x" {...externalLink}>Abadie et al. 2006</a>; <a href="https://doi.org/10.1080/01621459.2020.1840383" {...externalLink}>Abadie et al. 2022</a>; <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>Austin 2011</a>; <a href="https://doi.org/10.1002/sim.8502" {...externalLink}>Austin et al. 2020</a>; <a href="https://stat.ethz.ch/CRAN/web/packages/MatchIt/vignettes/estimating-effects.html" {...externalLink}>Greifer 2026</a>; <a href="https://doi.org/10.1002/sim.4200" {...externalLink}>Austin 2011</a>).</li>
                    <li>Wenn Sie bereits Matching-Vorlagen aus vorherigen Matching-Sitzungen gespeichert haben, haben
                        Sie die Möglichkeit, eine Ihrer Matching-Vorlagen mit Ihren spezifischen Matching-Angaben
                        aufzurufen und für den Matching-Prozess dieser Sitzung anzuwenden. Wählen Sie dazu Ihre
                        Matching-Vorlage aus und klicken Sie dann auf "Start".</li>
                </ul>
            </div>
        ),
    },
    dataSource: {
        overview: (
            <div>
                Es ist möglich, Daten, die lokal auf Ihrem Rechner abgespeichert sind, oder Daten, die im DRE
                (Digital Research Environment) abrufbar sind, hochzuladen und mit dem EpiSelector zu bearbeiten.
            </div>
        ),
        glossary: null,
        tips: (
            <div>
                Wählen Sie eine <strong>Datenquelle</strong> aus, aus der Sie Ihre Beobachtungen hochladen möchten.
                Sie können Ihre Daten lokal von Ihrem Gerät hochladen oder aus dem DRE (Digital Research Environment).
                <br/>
                Für das Hochladen aus dem DRE (Digital Research Environment) müssen Sie bereits im DRE registriert
                sein.
                <br/>
                Bitte beachten Sie, dass Ihre Daten im csv-Format vorliegen müssen. Die Variablen müssen sich in den
                Spalten, die Beobachtungen in den Zeilen befinden.
                <br/>
                EpiSelector führt keine Datenaufbereitung oder Behandlung fehlender Daten durch. Nutzer sind dafür
                verantwortlich, das Ausmaß fehlender Daten zu beurteilen und eine geeignete Strategie, wie
                beispielsweise multiple Imputation oder Complete-Case-Analyse, zu wählen, da dies Verzerrungen, die
                Stichprobengröße und die Generalisierbarkeit der Ergebnisse beeinflussen kann (<a href="https://doi.org/10.1093/ije/dyz032" {...externalLink}>Hughes et al. 2019</a>; <a href="https://doi.org/10.1136/bmj.b2393" {...externalLink}>Sterne et al. 2009</a>; <a href="https://doi.org/10.1002/sim.3944" {...externalLink}>White et al. 2010</a>).
            </div>
        ),
    },
    uploadData: {
        overview: (
            <div>
                In diesem Schritt wird die csv-Datei hochgeladen, mit deren Daten Vergleichsgruppen gebildet werden
                sollen, also ein Matching durchgeführt werden soll.
            </div>
        ),
        glossary: null,
        tips: (
            <div>
                Laden Sie hier Ihre csv-Datei hoch. <br/>
                Sie haben hierzu zwei Möglichkeiten:
                <ul>
                    <li>Sie ziehen Ihre csv-Datei aus dem Explorer in die vorgegebene eingerahmte Fläche, ODER</li>
                    <li>Sie klicken auf diese vorgegebene eingerahmte Fläche, damit sich der Explorer automatisch
                        öffnet. Wählen Sie nun Ihre csv-Datei aus, die Sie für den Matching-Prozess verwenden
                        möchten.</li>
                </ul>
            </div>
        ),
    },
    matchingMethod: {
        overview: (
            <div>
                <strong>Variablen-Matching:</strong><br/>
                Sollen die Vergleichsgruppen exakt hinsichtlich einer Messgröße, z. B. des Alters, übereinstimmen, und
                Paare mit jeweils einem Patienten aus beiden Vergleichsgruppen gebildet werden, wird ein exaktes
                Matching nach Alter mit einem Matching-Verhältnis von 1:1 durchgeführt. Bei diesem Matching wird dann
                beispielsweise eine 75-jährige Person aus der einen Vergleichsgruppe mit einer 75-jährigen Person aus
                der anderen Gruppe gematcht, also Paare mit jeweils zwei Personen gebildet, die exakt gleich alt
                sind. Die Angabe eines Toleranzbereiches, z.B. +- 3 Jahre, ermöglicht ein Matching von einer
                75-jährigen Person mit einer Person im Alter von 72 bis 78 Jahren. In der Regel dient ein
                Toleranzbereich dazu, die Bildung von Paaren mit ausreichender Ähnlichkeit zu ermöglichen, wenn ein
                exaktes Matching zu wenige Paare ergibt. Dies könnte schon dadurch erforderlich werden, dass das
                Alter nicht in Jahren, sondern auch auf Monat und Tag genau bekannt ist, weil beim exakten Matching
                nach Alter in diesem Fall nur Paare mit Patienten, die auf den Tag genau gleich alt sind, gebildet
                werden. Variablen-Matching kann auch hinsichtlich mehrerer Messgrößen durchgeführt werden, häufig
                wird neben dem Alter auch nach Geschlecht gematcht.
                <br/><br/>
                <strong>"Propensity Score Matching"</strong><br/>
                Alle Kovariaten, die als Confounder zwischen Behandlungs- und Vergleichsgruppe auszugleichen sind,
                werden zu einem einzigen Propensity Score pro Proband zusammengefasst und zum Matching verwendet. Der
                Propensity Score ermöglicht es, eine (nicht-randomisierte) Beobachtungsstudie so zu konzipieren und
                zu analysieren, dass sie einige der spezifischen Merkmale einer randomisierten kontrollierten Studie
                nachahmt (Austin 2011 DOI: <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>10.1080/00273171.2011.568786</a>). Der Propensity Score hat den Vorteil, dass die Dimensionen in dem Sinne reduziert werden, dass
                mehrere Kovariaten durch einen einzigen Score ersetzt werden, um einen Probanden zu beschreiben
                (Zhao 2021 <a href="http://dx.doi.org/10.21037/at" {...externalLink}>http://dx.doi.org/10.21037/at</a>).
            </div>
        ),
        glossary: (
            <div>
                <strong>"Variablen-Matching"</strong> ist eine Methode, bei der Personen der Behandlungsgruppe und
                Personen der Vergleichsgruppe unter Verwendung der gleichen Werte innerhalb einer definierten
                Umgebung von im Vorhinein festgelegten Kovariaten einander zugeordnet ("gematcht") werden (Zhao 2021 <a href="http://dx.doi.org/10.21037/at" {...externalLink}>http://dx.doi.org/10.21037/at</a>).
                <br/><br/>
                Der <strong>"Propensity Score" </strong> ist die Wahrscheinlichkeit der Behandlung in Abhängigkeit
                von den beobachteten Ausgangsmerkmalen. Der Propensity Score ist ein ausgleichender Score. Bedingt
                durch das Matching basierend auf dem Propensity Score wird die Verteilung der beobachteten
                Ausgangskovariaten, die in die Berechnung des Propensity Score einfließen, zwischen den beiden
                Vergleichsgruppen ähnlich sein (Austin 2011 DOI: <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>10.1080/00273171.2011.568786</a>).
            </div>
        ),
        tips: (
            <div>
                <strong>Variablen-Matching:</strong> Diese Methode ist anwendbar, wenn nur wenige Kovariaten die
                Behandlungszuweisung beeinflussen können. Wenn die Anzahl der Kovariaten zunimmt, steigt die Anzahl
                der möglichen Übereinstimmungen exponentiell an, auch wenn alle Kovariaten binär sind, was zu einem
                schlechten Übereinstimmungsergebnis führt (Zhao 2021 <a href="http://dx.doi.org/10.21037/at" {...externalLink}>http://dx.doi.org/10.21037/at</a>). In diesem Fall ist dann das <strong>"Propensity Score Matching"</strong> geeigneter.
            </div>
        ),
    },
    matchingVariables: {
        overview: (
            <div>
                Anhand der Matching-Variablen sollen Unterschiede in den Vergleichsgruppen so gut wie möglich
                ausgeglichen werden, um mögliche Verzerrungen in den Analysen zu reduzieren. Typische
                Matching-Variablen können beispielsweise Alter, Geschlecht und der allgemeine Gesundheitszustand,
                bzw. Vorerkrankungen sein.
            </div>
        ),
        glossary: (
            <div>
                <strong>Matching-Variablen</strong> sind die Merkmale oder Variablen, die bei einem Matching-Prozess
                verwendet werden, um ähnliche Paare bzw. Vergleichsgruppen zu bilden.
            </div>
        ),
        tips: (
            <div>
                Die <strong>Auswahl der Matching-Variablen</strong> sollte auf theoretischen Überlegungen und
                Fachkenntnissen basieren, um sicherzustellen, dass wichtige Einflussfaktoren berücksichtigt werden.
                Die Matching-Variablen sollten als <strong>wichtige Einflussfaktoren auf die Behandlungszuweisung</strong> betrachtet werden.
                <br/>
                Sie können mehrere Variablen auswählen, nach denen die Behandelten und die Nichtbehandelten gematcht
                werden sollen. Bitte beachten Sie, dass bei diesem Matching-Verfahren der Ausgleich zwischen den
                Vergleichsgruppen umso schwieriger wird, je mehr Variablen Sie auswählen und je mehr Ausprägungen
                die Matching-Variablen haben. Metrische Variablen (z.B. Alter, bestimmte medizinische Parameter)
                sind daher für dieses Matching-Verfahren nur dann geeignet, wenn eine entsprechende <strong>Matching-Toleranz (Caliper)</strong> angegeben wird.
            </div>
        ),
    },
    matchingTolerances: {
        overview: (
            <div>
                Die Matching-Toleranz erlaubt es, dass z.B. das Matching nach Alter auch dann durchgeführt werden
                kann, wenn keine bzw. nicht immer exakte Übereinstimmungen hinsichtlich des Alters vorliegen. Z.B.
                kann bei Angabe einer Matching-Toleranz von +- 5 Jahren eine 70-jährige Person mit einer 75-jährigen
                Person gematcht werden.
            </div>
        ),
        glossary: (
            <div>
                Die <strong>Matching-Toleranz</strong> bestimmt, was als genaue Übereinstimmung gilt (<a href="https://cran.r-project.org/web/packages/MatchIt/MatchIt.pdf" {...externalLink}>https://cran.r-project.org/web/packages/MatchIt/MatchIt.pdf</a>).
            </div>
        ),
        tips: (
            <div>
                Die Angabe einer Matching-Toleranz ist besonders dann sinnvoll, wenn durch eine exakte
                Übereinstimmung der Störgröße (z.B. Alter) zu wenige Matching-Paare gefunden werden können.
            </div>
        ),
    },
    variableGroupIndicator: {
        overview: (
            <div>
                Zum Durchführen des Matchings müssen die Gruppen, aus denen Personen gematcht werden sollen,
                definiert werden. Die Variable, anhand derer die beiden Gruppen definiert werden, muss binär sein und
                wird hier "Gruppenindikator" genannt.
            </div>
        ),
        glossary: (
            <div>
                Der <strong>Gruppenindikator</strong> ist die Variable, die bestimmt, ob eine Person der
                Behandlungs- oder der Vergleichsgruppe angehört.
            </div>
        ),
        tips: (
            <div>
                Es kann hier nur eine einzige Variable als <strong>Gruppenindikator</strong> ausgewählt werden, da
                der Gruppenindikator die Variable zur Definition der Zugehörigkeit zur Behandlungsgruppe oder zur
                Vergleichsgruppe ist.
            </div>
        ),
    },
    groupIndicator: {
        overview: (
            <div>
                Um den Propensity Score zu berechnen, muss die Zielvariable des Propensity Scores, die binär ist und
                zwischen Behandelten und Nichtbehandelten differenziert, definiert werden. Klassischerweise enthält
                die Zielvariable die Informationen zur Behandlungszuweisung z.B. ob jemand eine bestimmte Therapie
                erhält oder nicht. Hinweis: Der Propensity Score wird mit einer Regressionsmethode berechnet, die
                eine Zielvariable verwendet; der hier ausgewählte Gruppenindikator entspricht dieser Zielvariable des
                Propensity Scores.
            </div>
        ),
        glossary: (
            <div>
                Die <strong>Zielvariable des Propensity Scores</strong> ist die abhängige binäre Variable, die in dem
                Modell zur Berechnung des Propensity Scores verwendet wird und angibt, ob eine Person der
                Behandlungs- oder der Vergleichsgruppe zuzuordnen ist. Die Zielvariable dient der Schätzung der
                Wahrscheinlichkeit für alle Patienten, die Behandlung zu erhalten (also des individuellen Propensity
                Scores).
            </div>
        ),
        tips: (
            <div>
                Wählen Sie hier die Variable aus, die die Information enthält, ob ein:e Patient:in eine Behandlung
                erhalten hat oder nicht. Diese Variable ist im Propensity Score-Berechnungsmodell die abhängige
                Variable. <strong>Sie können nur eine einzige und binäre Variable auswählen.</strong>
            </div>
        ),
    },
    covariates: {
        overview: (
            <div>
                Es ist wichtig, alle Variablen in das Matching-Verfahren einzubeziehen, von denen bekannt ist, dass
                sie sowohl mit der Behandlungszuweisung als auch mit der Zielgröße der Studie (Outcome)
                zusammenhängen. Hintergrund dafür ist, die Annahme des Prinzips der ignorierbaren Behandlungszuweisung
                zu erfüllen. Der Entscheidung, welche Kovariaten in den Matching-Prozess einbezogen werden sollen,
                liegt das Prinzip der strikten Ignoranz zu Grunde. Das bedeutet, dass Matching-Methoden und die
                meisten nicht-experimentellen Studienmethoden auf Ignoranz beruhen, d. h. auf der <strong>Annahme,
                dass es keine unbeobachteten Unterschiede zwischen den Vergleichsgruppen gibt</strong>, in
                Abhängigkeit von den beobachteten Kovariaten. (Rubin et al. 1996 <a href="https://doi.org/10.2307/2533160" {...externalLink}>https://doi.org/10.2307/2533160</a>; Stuart et al. 2010 <a href="https://doi.org/10.1214%2F09-STS313" {...externalLink}>https://doi.org/10.1214%2F09-STS313</a>).
            </div>
        ),
        glossary: (
            <div>
                Kontrollvariablen sind Variablen, die im Rahmen der Studie erhoben wurden, aber nicht das Ergebnis
                oder die Exposition von Interesse darstellen (Inacio 2015 <a href="https://doi.org/10.1007/s11999-015-4239-4" {...externalLink}>https://doi.org/10.1007/s11999-015-4239-4</a>) (Caliendo et al. 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>).
            </div>
        ),
        tips: (
            <div>
                Wählen Sie hier die Variablen aus, die in die Berechnung des Propensity Scores einfließen sollen und
                nach denen die Behandlungs- und Vergleichsgruppe durch das Matching ausgeglichen werden sollen.
                Mehrfachnennungen, d.h. die Auswahl mehrerer Variablen, sind möglich.
            </div>
        ),
    },
    scoreMethod: {
        overview: (
            <div>
                Es gibt verschiedene Möglichkeiten der Propensity Score-Berechnung. Aktuell wird im EpiSelector die
                gängigste Methode, nämlich die Berechnung mittels logistischer Regression, angeboten. Geplant ist zu
                einem späteren Zeitpunkt aber auch die Berechnung des Propensity Scores mit
                Machine-Learning-Methoden (Caliendo et al. 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>); (Inacio 2015 <a href="https://doi.org/10.1007/s11999-015-4239-4" {...externalLink}>https://doi.org/10.1007/s11999-015-4239-4</a>).
            </div>
        ),
        glossary: (
            <div>
                Der <strong>Propensity Score </strong> wird durch Anpassung eines logistischen Regressionsmodells mit
                der Behandlung als abhängige Variable berechnet. Das <strong>logistische Regressionsmodell </strong>
                misst die Veränderung der Wahrscheinlichkeit einer bestimmten abhängigen Variable bei einer Reihe
                unabhängiger Variablen und ist die allgemein gebräuchlichste Methode, um den Propensity Score zu
                berechnen (Inacio et al. 2015 <a href="https://doi.org/10.1007/s11999-015-4239-4" {...externalLink}>https://doi.org/10.1007/s11999-015-4239-4</a>) (Rubin et al. 1996 <a href="https://doi.org/10.2307/2533160" {...externalLink}>https://doi.org/10.2307/2533160</a>) (Austin 2011 <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>https://doi.org/10.1080/00273171.2011.568786</a>).
            </div>
        ),
        tips: (
            <div>
                Aktuell steht Ihnen ausschließlich die logistische Regression zur Berechnung des Propensity Scores
                zur Verfügung. Machine-Learning-Methoden werden Ihnen in einer zukünftigen Version angeboten.
            </div>
        ),
    },
    matchingAlgorithm: {
        overview: (
            <div>
                <strong>Propensity-Score-Matching-Schätzer</strong> unterscheiden sich nicht nur in der Art und Weise,
                anhand welches <strong>Matching-Algorithmus</strong> die behandelten Individuen mit den
                Nicht-Behandelten gematcht werden, sondern auch in Bezug auf die Angabe eines <strong>Calipers</strong>,
                des <strong>Matching-Ratios</strong> und der <strong>möglichen Mehrfachverwendung</strong> einer
                Kontrolle (Caliendo et al. 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>).
            </div>
        ),
        glossary: (
            <div>
                <strong>Nearest Neighbor Matching (NNM):</strong> In seiner einfachsten Form wählt das 1 : 1 Nearest
                Neighbor Matching für jedes behandelte Individuum i in einer bestimmten Reihenfolge ein nicht
                behandeltes Individuum mit dem geringsten Abstand zum Individuum i. (Stuart et al 2010 <a href="https://doi.org/10.1214/09-STS313" {...externalLink}>10.1214/09-STS313</a>; Rubin 1973 <a href="https://doi.org/10.2307/2529684" {...externalLink}>https://doi.org/10.2307/2529684</a>) <strong>Das Optimal Matching (OM)</strong> findet die engste Paarung von Individuen unter
                Berücksichtigung bestimmter Anforderungen oder Beschränkungen für das Gleichgewicht der Kovariaten
                (Rosenbaum 2020 <a href="https://dx.doi.org/10.1146/annurev-statistics-031219-041058" {...externalLink}>https://dx.doi.org/10.1146/annurev-statistics-031219-041058</a>). Das Optimal Matching vermeidet das Problem, dass die Reihenfolge, in der die behandelten
                Subjekte gematcht werden, die Qualität der Matches verändert, indem es bei der Auswahl der einzelnen
                Matches die Gesamtheit der Matches berücksichtigt und das globale Abstandsmaß minimiert (Rubin et al
                1996 <a href="https://doi.org/10.2307/2533160" {...externalLink}>https://doi.org/10.2307/2533160</a>) (Stuart et al 2010 <a href="https://doi.org/10.1214%2F09-STS313" {...externalLink}>https://doi.org/10.1214%2F09-STS313</a>)
            </div>
        ),
        tips: (
            <div>
                <strong>Beim Matching mit Zurücklegen</strong> besteht ein Kompromiss zwischen Verzerrung und Varianz.
                Wenn wir das Zurücklegen zulassen, steigt die durchschnittliche Qualität des Abgleichs und die
                Verzerrung nimmt ab. Dies ist von besonderem Interesse bei Daten, bei denen die
                Propensity-Score-Verteilung in der Behandlungs- und in der Vergleichsgruppe sehr unterschiedlich ist
                (Caliendo 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>; Iwagami et al. 2022 <a href="https://doi.org/10.37737/ace.22005" {...externalLink}>https://doi.org/10.37737/ace.22005</a>).
            </div>
        ),
    },
    caliper: {
        overview: (
            <div>
                In diesem Schritt geht es darum festzulegen, <strong>wie ähnlich</strong> die Propensity Scores einer
                behandelten Person und einer nicht behandelten Person sein sollen, damit diese gematcht werden. Z.B.
                werden bei einem <strong>Caliper</strong> von 0 die Behandelten mit Nichtbehandelten gematcht, deren
                Propensity Scores exakt übereinstimmen. Je kleiner der Caliper gewählt wird, desto weniger passende
                Paare können gefunden werden. Dies kann insbesondere bei einer geringen Gruppengröße dazu führen,
                dass für eine Studie nicht ausreichend Paare gebildet werden können.
            </div>
        ),
        glossary: (
            <div>
                Wenn sich die Verteilung der Propensity Scores zwischen der Behandlungs- und der Vergleichsgruppe
                stark unterscheidet, kann der Abstand zwischen den Propensity Scores eines gematchten Paares sehr
                groß sein. In diesem Fall ist es ratsam, beim Matching einen Caliper hinzuzufügen. Auf diese Weise
                können für jeden Fall nur Kontrollen mit einem PS innerhalb eines begrenzten Bereichs gematcht
                werden. Wenn keine passende nicht behandelte Person gefunden werden kann, sollte diese behandelte
                Person verworfen werden (Zhao 2021 <a href="http://dx.doi.org/10.21037/atm-20-3998" {...externalLink}>http://dx.doi.org/10.21037/atm-20-3998</a>).
            </div>
        ),
        tips: (
            <div>
                Beim Nearest-Neighbor-Matching besteht die Gefahr eines schlechten Matches, wenn der nächste Nachbar
                weit entfernt ist. Dies kann vermieden werden, indem eine Toleranzschwelle für den maximalen
                Propensity-Score-Abstand (Caliper) festgelegt wird. Schlechte Matches werden vermieden und die
                Qualität des Matchings erhöht (Caliendo 2008 <a href="https://doi.org/10.1111/j.1467-6419.2007.00527.x" {...externalLink}>https://doi.org/10.1111/j.1467-6419.2007.00527.x</a>).
                <br/>
                Obwohl es keinen Goldstandard für maximal akzeptable Unterschiede gibt, wurde in einer
                Simulationsstudie von Austin eine Caliper-Breite von 0,2 vorgeschlagen (Austin 2011 <a href="https://doi.org/10.1002/pst.433" {...externalLink}>https://doi.org/10.1002/pst.433</a>).
                Wir schlagen vor:
                <ol>
                    <li>wenn die Matching-Leistung schlecht ist (z. B. wenn einige Kovariaten nicht ausgeglichen
                        sind), kann das Matching mit einer engeren Caliper-Breite durchgeführt werden,</li>
                    <li>wenn das Matching erfolgreich, aber die Anzahl der gematchten Paare gering ist, kann die
                        Caliper-Breite erweitert werden (Zhao et al. 2021 <a href="https://doi.org/10.21037/atm-20-3998" {...externalLink}>https://doi.org/10.21037/atm-20-3998</a>).</li>
                </ol>
            </div>
        ),
    },
    matchingRatio: {
        overview: (
            <div>
                Hier geht es darum, das <strong>Verhältnis</strong> zwischen Behandelten und Nichtbehandelten
                festzulegen, d.h. ob z.B. eine behandelte Person mit jeweils einer nicht behandelten Person oder mit
                mehreren Unbehandelten gematcht werden soll.
            </div>
        ),
        glossary: (
            <div>
                Das <strong>Matching-Verhältnis</strong> gibt an, mit wie vielen Nichtbehandelten eine behandelte
                Person gematcht wird.
            </div>
        ),
        tips: (
            <div>
                Bitte geben Sie hier das <strong>Verhältnis zwischen Behandelten und Nichtbehandelten</strong> an, in
                dem das Matching durchgeführt werden soll. Es kann vorkommen, dass einer behandelten Person nicht die
                vorgegebene Anzahl an Nichtbehandelten zugeordnet werden kann. Beispiel: In einer Fall-Kontroll-Studie
                mit einem Matching-Faktor von 1:4 können einige Fälle weniger als die geplanten vier Kontrollen
                finden. Es ist jedoch nicht notwendig, diese Paare auszuschließen, wenn die Matching-Faktoren oder
                die gematchten Datensätze von Fällen und Kontrollen in der Analyse geschichtet werden. Das Mischen
                von Paaren mit unterschiedlichen Matching-Faktoren führt nicht zu einer verzerrten Schätzung, solange
                eine angemessene Anpassung der Matching-Faktoren vorgenommen wird (Iwagami et al. 2022 <a href="https://doi.org/10.37737/ace.22005" {...externalLink}>https://doi.org/10.37737/ace.22005</a>).
            </div>
        ),
    },
    matchingResults: {
        overview: (
            <div>
                Am Ende des Matching-Prozesses wird der für das Matching verwendete Datensatz im Hinblick auf einen <strong>Prä-Post-Matching-Vergleich</strong> beschrieben, d. h. im Hinblick auf die Anzahl der Variablen und
                Beobachtungen sowie die Anzahl der Behandelten und Nichtbehandelten. <strong>Zum einen</strong> wird <strong>tabellarisch</strong> dargestellt, <strong>wie und ob</strong> das Matching die Mittelwerte bzw. die <strong>standardisierte Mittelwertsdifferenz </strong>(bei kontinuierlichen Variablen) und <strong>die Anteile bzw. die rohe Anteilsdifferenz</strong> (bei kategorialen Variablen) zwischen den Vergleichsgruppen hinsichtlich der zu balancierenden
                Variablen angeglichen hat. <strong>Zum anderen</strong> wird die Ausgewogenheit der Kontrollvariablen
                durch <strong>grafische Darstellungen</strong> verdeutlicht. Für die kontinuierlichen Variablen
                werden <strong>Boxplots</strong> verwendet und für die kategorialen Variablen <strong>gespiegelte
                Histogramme</strong>, um die Balancierung durch das Matching visuell darzustellen.
            </div>
        ),
        glossary: null,
        tips: (
            <div>
                Hier erhalten Sie <strong>tabellarisch und graphisch</strong> Ihr Matching-Ergebnis und können die
                Balancierung der von Ihnen ausgewählten Kovariaten überprüfen.
            </div>
        ),
    },
    dataExport: {
        overview: (
            <div>
                Hier haben Sie die Möglichkeit, die <strong>gematchten Daten</strong> für Ihre weiteren Analysen zu
                speichern, das <strong>Matching-Protokoll</strong> für Ihre Publikationen herunterzuladen und die <strong>Matching-Vorlage</strong> für weitere Matching-Prozesse zu speichern.
            </div>
        ),
        glossary: null,
        tips: (
            <div>
                Hier erhalten Sie die Möglichkeit, folgende Daten <strong>lokal zu speichern</strong>:
                <ol>
                    <li><strong>Ihr Matching-Protokoll:</strong> das Matching-Protokoll beinhaltet die
                        Datensatzbeschreibungen Ihres originalen und Ihres gematchten Datensatzes. Zusätzlich sind
                        sämtliche Angaben, die Sie im Laufe des Matching-Prozesses getroffen haben, sowie Angaben zur
                        Balancierung von Behandlungs- und Vergleichsgruppe inklusive der Graphiken der
                        Matching-Ergebnisse enthalten.</li>
                    <li><strong>Ihren gematchten Datensatz:</strong> Ihr gematchter Datensatz enthält nur noch die
                        gematchten Paare. Personen der Behandlungsgruppe, für die keine passende nichtbehandelte
                        Person gefunden werden konnte, oder Nichtbehandelte, die nicht zum Matching benötigt wurden,
                        sind nicht mehr im gematchten Datensatz enthalten.</li>
                    <li><strong>Ihre Matching-Vorlage:</strong> optional können Sie Ihre getroffenen Angaben im
                        Matching-Prozess für weitere Matching-Vorgänge als Matching-Vorlage speichern.</li>
                </ol>
                EpiSelector unterstützt die Auswahl von Vergleichsgruppen, führt jedoch keine anschließenden
                statistischen Analysen durch. Nutzer sind dafür verantwortlich, Analysemethoden anzuwenden, die für
                das jeweilige Matching-Design geeignet sind (z. B. 1:n Matching, Matching mit Zurücklegen,
                Matching-Sets, Matching-Gewichte und Abhängigkeiten zwischen Beobachtungen). Werden diese
                Eigenschaften nicht angemessen berücksichtigt, kann dies zu ungenauen Standardfehlern und fehlerhaften
                statistischen Schlussfolgerungen führen (<a href="https://doi.org/10.1111/j.1468-0262.2006.00655.x" {...externalLink}>Abadie et al. 2006</a>; <a href="https://doi.org/10.1080/01621459.2020.1840383" {...externalLink}>Abadie et al. 2022</a>; <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>Austin 2011</a>; <a href="https://doi.org/10.1002/sim.8502" {...externalLink}>Austin et al. 2020</a>; <a href="https://stat.ethz.ch/CRAN/web/packages/MatchIt/vignettes/estimating-effects.html" {...externalLink}>Greifer 2026</a>; <a href="https://doi.org/10.1002/sim.4200" {...externalLink}>Austin 2011</a>).
            </div>
        ),
    },
};

export const mainpageSections = {
    disclaimer: {
        body: (
            <div>
                Dieser Beobachtungsstudienassistent wurde mit größtmöglicher Sorgfalt erstellt. Der Anbieter dieser
                Applikation übernimmt jedoch keine Gewähr für die Richtigkeit und Aktualität der bereitgestellten
                Matching-Prozeduren und dazugehörigen Inhalte und Informationen. Die Nutzung dieser Applikation
                erfolgt auf eigene Gefahr und ersetzt nicht die Konsultation einer Statistikerin:eines Statistikers
                bzw. einer Epidemiologin:eines Epidemiologen.
                <br/><br/>
                Der Studienassistent basiert auf der kostenlosen und frei zugänglichen Software R (R Core Team, 2022)
                und Software-Paketen in R. Das Matching wurde mit dem „MatchIt“-Paket (Ho, 2011) durchgeführt, die
                Ausgewogenheit der Kovariaten wurde mit dem „Cobalt“-Paket (Greifer, 2022) bewertet und die Graphiken
                mit dem Paket „ggplot2“ erstellt.
                <br/><br/>
                EpiSelector führt keine Datenaufbereitung oder Behandlung fehlender Daten durch. Nutzer sind dafür
                verantwortlich, das Ausmaß fehlender Daten zu beurteilen und eine geeignete Strategie, wie
                beispielsweise multiple Imputation oder Complete-Case-Analyse, zu wählen, da dies Verzerrungen, die
                Stichprobengröße und die Generalisierbarkeit der Ergebnisse beeinflussen kann (<a href="https://doi.org/10.1093/ije/dyz032" {...externalLink}>Hughes et al. 2019</a>; <a href="https://doi.org/10.1136/bmj.b2393" {...externalLink}>Sterne et al. 2009</a>; <a href="https://doi.org/10.1002/sim.3944" {...externalLink}>White et al. 2010</a>).
                <br/><br/>
                EpiSelector unterstützt die Auswahl von Vergleichsgruppen, führt jedoch keine anschließenden
                statistischen Analysen durch. Nutzer sind dafür verantwortlich, Analysemethoden anzuwenden, die für
                das jeweilige Matching-Design geeignet sind (z. B. 1:n Matching, Matching mit Zurücklegen,
                Matching-Sets, Matching-Gewichte und Abhängigkeiten zwischen Beobachtungen). Werden diese
                Eigenschaften nicht angemessen berücksichtigt, kann dies zu ungenauen Standardfehlern und fehlerhaften
                statistischen Schlussfolgerungen führen (<a href="https://doi.org/10.1111/j.1468-0262.2006.00655.x" {...externalLink}>Abadie et al. 2006</a>; <a href="https://doi.org/10.1080/01621459.2020.1840383" {...externalLink}>Abadie et al. 2022</a>; <a href="https://doi.org/10.1080/00273171.2011.568786" {...externalLink}>Austin 2011</a>; <a href="https://doi.org/10.1002/sim.8502" {...externalLink}>Austin et al. 2020</a>; <a href="https://stat.ethz.ch/CRAN/web/packages/MatchIt/vignettes/estimating-effects.html" {...externalLink}>Greifer 2026</a>; <a href="https://doi.org/10.1002/sim.4200" {...externalLink}>Austin 2011</a>).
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
