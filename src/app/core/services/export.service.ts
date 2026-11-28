import { inject, Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { todayLocalDate } from '../utils/date.utils';
import { AnalyticsService, ReportFilter } from './analytics.service';

@Injectable({ providedIn: 'root' })
export class ExportService {
  private readonly analytics = inject(AnalyticsService);

  exportReportPdf(filter: ReportFilter): void {
    const report = this.analytics.getFilteredReportData(filter);
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

    doc.setFontSize(18);
    doc.text('SkillForge Learning Analytics Report', 40, 46);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on ${todayLocalDate()}`, 40, 64);

    autoTable(doc, {
      startY: 84,
      head: [['Metric', 'Value']],
      body: [
        ['Total Learning Hours', `${report.overview.totalHours} h`],
        ['Total Sessions', `${report.overview.totalSessions}`],
        ['Completed Goals', `${report.overview.completedGoalsCount} / ${report.overview.totalGoals} (${report.overview.goalCompletionRate}%)`],
        ['Average Daily Study Time', `${report.overview.avgDailyHours} h`],
        ['Average Weekly Study Time', `${report.overview.avgWeeklyHours} h`],
        ['Current / Longest Streak', `${report.overview.currentStreak}d / ${report.overview.longestStreak}d`],
        ['Flashcard Accuracy', `${report.overview.flashcardAccuracy}%`],
        ['Review Completion Rate', `${report.overview.reviewCompletionRate}%`],
      ],
      styles: { fontSize: 9 },
      headStyles: { fillColor: [29, 78, 216] },
    });

    const afterOverviewY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 260;

    if (report.hoursByGoal.length > 0) {
      autoTable(doc, {
        startY: afterOverviewY + 24,
        head: [['Learning Goal', 'Hours Logged', 'Progress']],
        body: report.hoursByGoal.map((g) => [g.title, `${g.hours} h`, `${g.progress}%`]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [15, 23, 42] },
      });
    }

    doc.save(`skillforge-report-${todayLocalDate()}.pdf`);
  }

  exportReportExcel(filter: ReportFilter): void {
    const report = this.analytics.getFilteredReportData(filter);
    const wb = XLSX.utils.book_new();

    const overviewRows = [
      { Metric: 'Total Learning Hours', Value: report.overview.totalHours },
      { Metric: 'Total Sessions', Value: report.overview.totalSessions },
      { Metric: 'Total Goals', Value: report.overview.totalGoals },
      { Metric: 'Completed Goals', Value: report.overview.completedGoalsCount },
      { Metric: 'Goal Completion Rate (%)', Value: report.overview.goalCompletionRate },
      { Metric: 'Avg Daily Hours', Value: report.overview.avgDailyHours },
      { Metric: 'Avg Weekly Hours', Value: report.overview.avgWeeklyHours },
      { Metric: 'Current Streak (days)', Value: report.overview.currentStreak },
      { Metric: 'Longest Streak (days)', Value: report.overview.longestStreak },
      { Metric: 'Flashcard Accuracy (%)', Value: report.overview.flashcardAccuracy },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overviewRows), 'Overview');

    if (report.hoursByGoal.length > 0) {
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(report.hoursByGoal),
        'Hours By Goal'
      );
    }

    if (report.dailySeries.length > 0) {
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(report.dailySeries),
        'Daily Hours'
      );
    }

    const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    saveAs(blob, `skillforge-report-${todayLocalDate()}.xlsx`);
  }

  exportReportCsv(filter: ReportFilter): void {
    const report = this.analytics.getFilteredReportData(filter);
    const lines = [
      'Section,Label,Value',
      `Overview,Total Hours,${report.overview.totalHours}`,
      `Overview,Goal Completion Rate %,${report.overview.goalCompletionRate}`,
      `Overview,Current Streak Days,${report.overview.currentStreak}`,
      `Overview,Flashcard Accuracy %,${report.overview.flashcardAccuracy}`,
      ...report.hoursByGoal.map(
        (g) => `Goal,"${g.title.replace(/"/g, '""')}",${g.hours}h (${g.progress}%)`
      ),
      ...report.dailySeries.map((d) => `Daily,${d.date},${d.hours}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, `skillforge-report-${todayLocalDate()}.csv`);
  }
}
