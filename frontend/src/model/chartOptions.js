import Highcharts from 'highcharts';

export function buildHistogramChartOptions(t, { width, height, showYLabels, pre }) {
    return {
        chart: {
            type: 'column',
            width,
            height
        },
        title: {
            text: ''
        },
        subtitle: {
            text: t(pre ? 'results:chart.subtitlePre' : 'results:chart.subtitlePost')
        },
        accessibility: {
            point: {
                valueDescriptionFormat: '{index}. {xDescription}, {value}%.'
            }
        },
        xAxis: [{
            categories: [],
            reversed: false,
            labels: {
                step: 1
            },
            accessibility: {
                description: t('results:chart.histXAxis')
            },
            title: {
                text: t('results:chart.selectedVariable')
            }
        }],
        yAxis: {
            title: {
                text: null
            },
            labels: {
                formatter: function () {
                    return Highcharts.numberFormat(Math.abs(this.value), 2) + '%';
                },
                enabled: showYLabels
            },
            accessibility: {
                description: t('results:chart.histYAxis'),
                rangeDescription: t('results:chart.histTooltip')
            }
        },

        plotOptions: {
            column: {
                borderWidth: 0,
                groupPadding: 0,
                shadow: false
            },
            series: {
                stacking: 'normal'
            }
        },

        tooltip: {
            formatter: function () {
                return Highcharts.numberFormat(Math.abs(this.point.y), 2) + ' %';
            }
        },

        legend: { enabled: false },

        credits: {
            enabled: false
        },

        series: [{
            name: t('results:chart.groupLegend1'),
            data: [],
            color: '#b11b18'
        }, {
            name: t('results:chart.groupLegend2'),
            data: [],
            color: '#1c4189'
        }]
    };
}

export function buildBoxplotChartOptions(t, { width, height, showYLabels, pre }) {
    return {
        chart: {
            type: 'boxplot',
            width,
            height
        },

        title: {
            text: ''
        },
        subtitle: {
            text: t(pre ? 'results:chart.subtitlePre' : 'results:chart.subtitlePost')
        },

        legend: {
            enabled: false
        },

        xAxis: {
            categories: [],
            title: {
                text: t('results:chart.boxplotXAxis')
            }
        },

        yAxis: {
            title: {
                text: t('results:chart.selectedVariable'),
                enabled: showYLabels ? undefined : false
            },
            labels: showYLabels
                ? { format: '{value:.2f}' }
                : { enabled: false }
        },

        credits: {
            enabled: false
        },

        series: [{
            name: 'Boxplot',
            colorByPoint: true,
            colors: ['#b11b18', '#1c4189'],
            data: [],
            tooltip: {
                headerFormat: '',
                valueDecimals: 2
            }
        }, {
            name: t('results:chart.outliers'),
            lineColor: 'black',
            type: 'scatter',
            data: [],
            marker: {
                fillColor: 'white',
                lineWidth: 1,
                lineColor: '#555'
            },
            tooltip: {
                pointFormat: t('results:chart.pointTooltip')
            }
        }]
    };
}

export function buildBalancePieChartOptions(t, colors) {
    return {
        chart: {
            plotBackgroundColor: null,
            plotBorderWidth: null,
            plotShadow: false,
            type: 'pie',
            width: 210,
            height: 220
        },
        credits: {
            enabled: false
        },
        title: {
            text: ''
        },
        subtitle: {
            text: t('results:chart.pieTitle')
        },
        tooltip: {
            pointFormat: '{series.name}: <b>{point.percentage:.2f}%</b>'
        },
        accessibility: {
            point: {
                valueSuffix: '%'
            }
        },
        plotOptions: {
            pie: {
                allowPointSelect: true,
                cursor: 'pointer',
                colors,
                dataLabels: {
                    enabled: true,
                    format: '{point.name}',
                    distance: -50,
                    filter: {
                        property: 'percentage',
                        operator: '>',
                        value: 4
                    }
                }
            }
        },
        series: [{
            name: t('results:chart.pieSeriesName'),
            data: []
        }]
    };
}
