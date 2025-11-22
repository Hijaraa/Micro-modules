package ma.projet.reportgeneratorservice.service;

import lombok.extern.slf4j.Slf4j;
import ma.projet.reportgeneratorservice.model.external.*;
import org.jfree.chart.ChartFactory;
import org.jfree.chart.JFreeChart;
import org.jfree.chart.ChartUtilities;
import org.jfree.chart.plot.PiePlot;
import org.jfree.chart.plot.PlotOrientation;
import org.jfree.data.category.DefaultCategoryDataset;
import org.jfree.data.general.DefaultPieDataset;
import org.springframework.stereotype.Service;

import java.awt.*;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
public class ChartService {

    private static final int CHART_WIDTH = 600;
    private static final int CHART_HEIGHT = 400;

    /**
     * Generate severity distribution pie chart
     */
    public byte[] generateSeverityPieChart(Map<String, Integer> severityCounts) {
        log.info("Generating severity pie chart");

        DefaultPieDataset dataset = new DefaultPieDataset();
        severityCounts.forEach(dataset::setValue);

        JFreeChart chart = ChartFactory.createPieChart(
                "Vulnerabilities by Severity",
                dataset,
                true, // legend
                true, // tooltips
                false // urls
        );

        // Customize chart
        PiePlot plot = (PiePlot) chart.getPlot();
        plot.setSectionPaint("CRITICAL", new Color(220, 53, 69)); // Red
        plot.setSectionPaint("HIGH", new Color(255, 193, 7));     // Orange
        plot.setSectionPaint("MEDIUM", new Color(255, 193, 7));   // Yellow
        plot.setSectionPaint("LOW", new Color(40, 167, 69));      // Green

        plot.setBackgroundPaint(Color.WHITE);
        plot.setOutlineVisible(false);

        chart.setBackgroundPaint(Color.WHITE);

        return chartToBytes(chart);
    }

    /**
     * Generate top issues bar chart
     */
    public byte[] generateTopIssuesBarChart(List<VulnerabilityReport.TopIssue> topIssues) {
        log.info("Generating top issues bar chart");

        DefaultCategoryDataset dataset = new DefaultCategoryDataset();

        // Take top 10 issues
        topIssues.stream()
                .limit(10)
                .forEach(issue -> dataset.addValue(
                        issue.getCount(),
                        "Count",
                        formatRuleName(issue.getRule())
                ));

        JFreeChart chart = ChartFactory.createBarChart(
                "Top 10 Security Issues",
                "Issue Type",
                "Count",
                dataset,
                PlotOrientation.HORIZONTAL,
                false, // legend
                true,  // tooltips
                false  // urls
        );

        // Customize chart
        chart.setBackgroundPaint(Color.WHITE);
        chart.getCategoryPlot().setBackgroundPaint(Color.WHITE);
        chart.getCategoryPlot().setRangeGridlinePaint(Color.LIGHT_GRAY);

        return chartToBytes(chart);
    }

    /**
     * Generate score trend line chart (simulated for now)
     */
    public byte[] generateScoreTrendChart(String projectId) {
        log.info("Generating score trend chart for project: {}", projectId);

        DefaultCategoryDataset dataset = new DefaultCategoryDataset();

        // Simulated historical data
        dataset.addValue(5.2, "Security Score", "Week 1");
        dataset.addValue(5.8, "Security Score", "Week 2");
        dataset.addValue(6.1, "Security Score", "Week 3");
        dataset.addValue(5.9, "Security Score", "Week 4");
        dataset.addValue(6.5, "Security Score", "Week 5");

        JFreeChart chart = ChartFactory.createLineChart(
                "Security Score Trend",
                "Time Period",
                "Score (0-10)",
                dataset,
                PlotOrientation.VERTICAL,
                false,
                true,
                false
        );

        // Customize
        chart.setBackgroundPaint(Color.WHITE);
        chart.getCategoryPlot().setBackgroundPaint(Color.WHITE);
        chart.getCategoryPlot().setRangeGridlinePaint(Color.LIGHT_GRAY);

        return chartToBytes(chart);
    }

    /**
     * Generate anomaly severity distribution
     */
    public byte[] generateAnomalySeverityChart(Map<String, Integer> alertsSummary) {
        log.info("Generating anomaly severity chart");

        DefaultPieDataset dataset = new DefaultPieDataset();
        alertsSummary.forEach(dataset::setValue);

        JFreeChart chart = ChartFactory.createPieChart(
                "Anomalies by Severity",
                dataset,
                true,
                true,
                false
        );

        // Customize
        PiePlot plot = (PiePlot) chart.getPlot();
        plot.setSectionPaint("CRITICAL", new Color(220, 53, 69));
        plot.setSectionPaint("WARNING", new Color(255, 193, 7));
        plot.setSectionPaint("INFO", new Color(23, 162, 184));

        plot.setBackgroundPaint(Color.WHITE);
        plot.setOutlineVisible(false);
        chart.setBackgroundPaint(Color.WHITE);

        return chartToBytes(chart);
    }

    /**
     * Convert chart to byte array
     */
    private byte[] chartToBytes(JFreeChart chart) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            ChartUtilities.writeChartAsPNG(baos, chart, CHART_WIDTH, CHART_HEIGHT);
            return baos.toByteArray();
        } catch (IOException e) {
            log.error("Error converting chart to bytes", e);
            throw new RuntimeException("Failed to generate chart", e);
        }
    }

    /**
     * Format rule name for display
     */
    private String formatRuleName(String ruleName) {
        // Create a Pattern and Matcher
        Pattern pattern = Pattern.compile("\\b[a-z]");
        Matcher matcher = pattern.matcher(ruleName.toLowerCase());

        // Use StringBuffer to build the result
        StringBuffer result = new StringBuffer();
        while (matcher.find()) {
            matcher.appendReplacement(result, matcher.group().toUpperCase());
        }
        matcher.appendTail(result);

        return result.toString().replace("_", " ");  // Replacing underscores with spaces
    }
}