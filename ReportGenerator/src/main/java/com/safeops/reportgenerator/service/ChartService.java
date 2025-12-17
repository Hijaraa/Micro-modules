package com.safeops.reportgenerator.service;

import org.jfree.chart.ChartFactory;
import org.jfree.chart.ChartUtils;
import org.jfree.chart.JFreeChart;
import org.jfree.chart.plot.CategoryPlot;
import org.jfree.chart.plot.PlotOrientation;
import org.jfree.chart.plot.PiePlot;
import org.jfree.chart.renderer.category.LineAndShapeRenderer;
import org.jfree.data.category.DefaultCategoryDataset;
import org.jfree.data.general.DefaultPieDataset;
import org.springframework.stereotype.Service;

import java.awt.*;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.Map;

@Service
public class ChartService {
    
    public String generatePieChartBase64(String title, Map<String, Long> data) throws IOException {
        DefaultPieDataset dataset = new DefaultPieDataset();
        data.forEach(dataset::setValue);
        
        JFreeChart chart = ChartFactory.createPieChart(
            title,
            dataset,
            true,
            true,
            false
        );
        
        PiePlot plot = (PiePlot) chart.getPlot();
        plot.setSectionPaint("CRITICAL", Color.RED);
        plot.setSectionPaint("HIGH", Color.ORANGE);
        plot.setSectionPaint("MEDIUM", Color.YELLOW);
        plot.setSectionPaint("LOW", Color.GREEN);
        
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ChartUtils.writeChartAsPNG(baos, chart, 600, 400);
        
        return Base64.getEncoder().encodeToString(baos.toByteArray());
    }
    
    public byte[] generatePieChartBytes(String title, Map<String, Long> data) throws IOException {
        DefaultPieDataset dataset = new DefaultPieDataset();
        data.forEach(dataset::setValue);
        
        JFreeChart chart = ChartFactory.createPieChart(
            title,
            dataset,
            true,
            true,
            false
        );
        
        PiePlot plot = (PiePlot) chart.getPlot();
        plot.setSectionPaint("CRITICAL", Color.RED);
        plot.setSectionPaint("HIGH", Color.ORANGE);
        plot.setSectionPaint("MEDIUM", Color.YELLOW);
        plot.setSectionPaint("LOW", Color.GREEN);
        
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ChartUtils.writeChartAsPNG(baos, chart, 600, 400);
        
        return baos.toByteArray();
    }
    
    public String generateLineChartBase64(String title, String xAxisLabel, String yAxisLabel, Map<String, Double> data) throws IOException {
        DefaultCategoryDataset dataset = new DefaultCategoryDataset();
        
        int index = 0;
        for (Map.Entry<String, Double> entry : data.entrySet()) {
            dataset.addValue(entry.getValue(), "Security Score", entry.getKey());
            index++;
        }
        
        JFreeChart chart = ChartFactory.createLineChart(
            title,
            xAxisLabel,
            yAxisLabel,
            dataset,
            PlotOrientation.VERTICAL,
            true,
            true,
            false
        );
        
        // Customize the chart
        CategoryPlot plot = (CategoryPlot) chart.getPlot();
        plot.setBackgroundPaint(Color.WHITE);
        plot.setRangeGridlinesVisible(true);
        plot.setRangeGridlinePaint(Color.LIGHT_GRAY);
        plot.setDomainGridlinesVisible(true);
        plot.setDomainGridlinePaint(Color.LIGHT_GRAY);
        
        // Set line color and style
        LineAndShapeRenderer renderer = new LineAndShapeRenderer(true, true);
        renderer.setSeriesPaint(0, new Color(52, 152, 219)); // Blue color
        renderer.setSeriesStroke(0, new BasicStroke(2.0f));
        plot.setRenderer(renderer);
        
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ChartUtils.writeChartAsPNG(baos, chart, 800, 400);
        
        return Base64.getEncoder().encodeToString(baos.toByteArray());
    }
}


