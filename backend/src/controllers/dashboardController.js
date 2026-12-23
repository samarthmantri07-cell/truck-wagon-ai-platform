const dashboardRepository = require('../repositories/dashboardRepository');

const getDashboardStats = async (req, res, next) => {
  try {
    const [totalDetections, totalLoaded, totalEmpty, totalTrucks, totalWagons, avgConfidence] = await Promise.all([
      dashboardRepository.getTotalDetections(),
      dashboardRepository.getObjectCountByClassNames(['loaded_truck', 'loaded_wagon']),
      dashboardRepository.getObjectCountByClassNames(['empty_truck', 'empty_wagon']),
      dashboardRepository.getObjectCountByClassNames(['loaded_truck', 'empty_truck']),
      dashboardRepository.getObjectCountByClassNames(['loaded_wagon', 'empty_wagon']),
      dashboardRepository.getAverageConfidence(),
    ]);

    const uptimeSec = Math.floor(process.uptime());
    const hrs = Math.floor(uptimeSec / 3600);
    const mins = Math.floor((uptimeSec % 3600) / 60);

    res.json({
      total_detections: totalDetections,
      loaded: totalLoaded,
      empty: totalEmpty,
      trucks: totalTrucks,
      wagons: totalWagons,
      avg_accuracy: Number((avgConfidence * 100).toFixed(1)),
      active_cameras: 1,
      system_uptime: `${hrs}h ${mins}m`
    });
  } catch (error) {
    next(error);
  }
};

const getAnalytics = async (req, res, next) => {
  try {
    const throughput = await dashboardRepository.getAnalyticsThroughput();
    res.json(throughput);
  } catch (error) {
    next(error);
  }
};

const getReports = (req, res, next) => {
  try {
    res.json({ message: 'Use /api/reports for inspection reports' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats, getAnalytics, getReports };
