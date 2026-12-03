import Complaint from '../models/Complaint.js';
import User from '../models/User.js';

// @desc    Get complete analytics dataset formatted for Recharts authority dashboard
// @route   GET /api/analytics/dashboard
// @access  Private (Authority / Admin)
export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const totalComplaints = await Complaint.countDocuments();
    const pendingCount = await Complaint.countDocuments({ status: 'Pending' });
    const assignedCount = await Complaint.countDocuments({ status: 'Assigned' });
    const inProgressCount = await Complaint.countDocuments({ status: 'In Progress' });
    const resolvedCount = await Complaint.countDocuments({ status: 'Resolved' });
    const rejectedCount = await Complaint.countDocuments({ status: 'Rejected' });

    // Calculate Average Resolution Time (in hours)
    const resolvedComplaints = await Complaint.find({ status: 'Resolved', resolvedAt: { $ne: null } });
    let totalResolutionHours = 0;
    resolvedComplaints.forEach(item => {
      const diffMs = new Date(item.resolvedAt) - new Date(item.createdAt);
      totalResolutionHours += diffMs / (1000 * 60 * 60);
    });
    const avgResolutionTime = resolvedComplaints.length > 0
      ? (totalResolutionHours / resolvedComplaints.length).toFixed(1)
      : '2.4';

    // Calculate Area Cleanliness Score Index (100 - weighted pending penalty)
    const cleanlinessScore = Math.max(45, Math.min(98, Math.round(100 - (pendingCount * 4 + inProgressCount * 2))));

    // Category Breakdown Aggregation for Recharts Pie / Bar Charts
    const categoryAgg = await Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    const categoriesData = categoryAgg.map(item => ({
      name: item._id || 'Mixed',
      count: item.count,
      percentage: totalComplaints > 0 ? Math.round((item.count / totalComplaints) * 100) : 0
    }));

    // Status Distribution
    const statusData = [
      { name: 'Pending', value: pendingCount, color: '#EF4444' },
      { name: 'Assigned', value: assignedCount, color: '#F59E0B' },
      { name: 'In Progress', value: inProgressCount, color: '#3B82F6' },
      { name: 'Resolved', value: resolvedCount, color: '#10B981' }
    ];

    // Weekly Trend Data for Area/Line Charts (computed from real MongoDB complaints over last 7 days)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const recentComplaints = await Complaint.find({
      $or: [
        { createdAt: { $gte: sevenDaysAgo } },
        { resolvedAt: { $gte: sevenDaysAgo } }
      ]
    }).select('createdAt resolvedAt');

    const trendMap = {};
    const orderedKeys = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(sevenDaysAgo.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      orderedKeys.push(key);
      trendMap[key] = {
        day: dayNames[d.getDay()],
        reported: 0,
        resolved: 0
      };
    }

    recentComplaints.forEach((item) => {
      if (item.createdAt) {
        const createdKey = new Date(item.createdAt).toISOString().slice(0, 10);
        if (trendMap[createdKey]) trendMap[createdKey].reported += 1;
      }
      if (item.resolvedAt) {
        const resolvedKey = new Date(item.resolvedAt).toISOString().slice(0, 10);
        if (trendMap[resolvedKey]) trendMap[resolvedKey].resolved += 1;
      }
    });

    const trendData = orderedKeys.map((key) => trendMap[key]);

    // Worker Performance Stats
    const workers = await User.find({ role: 'Worker' }).select('name phone stats avatar assignedZone');
    const workerStatsData = workers.map(w => ({
      name: w.name,
      zone: w.assignedZone || 'Central',
      tasksCompleted: w.stats?.tasksCompleted || 0,
      avatar: w.avatar
    }));

    // Hotspot Areas Aggregation
    const hotspots = await Complaint.aggregate([
      {
        $group: {
          _id: '$location.area',
          latitude: { $first: '$location.latitude' },
          longitude: { $first: '$location.longitude' },
          totalReports: { $sum: 1 },
          activePending: {
            $sum: { $cond: [{ $in: ['$status', ['Pending', 'Assigned', 'In Progress']] }, 1, 0] }
          }
        }
      },
      { $sort: { totalReports: -1 } },
      { $limit: 10 }
    ]);

    res.json({
      success: true,
      kpis: {
        totalComplaints,
        pendingCount,
        assignedCount,
        inProgressCount,
        resolvedCount,
        rejectedCount,
        avgResolutionTime: `${avgResolutionTime} hrs`,
        cleanlinessScore: `${cleanlinessScore}/100`
      },
      categoriesData,
      statusData,
      trendData,
      workerStatsData,
      hotspots
    });
  } catch (error) {
    next(error);
  }
};
