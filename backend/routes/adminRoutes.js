const express = require("express");
const router = express.Router();

const RoadReport = require("../models/RoadReport");

// GET ALL ROAD REPORTS
router.get("/reports", async (req, res) => {
    try {
        const reports = await RoadReport.find().sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: reports.length,
            reports: reports
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching road reports",
            error: error.message
        });
    }
});

module.exports = router;