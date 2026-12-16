const mongoose = require("mongoose");

const roadReportSchema = new mongoose.Schema({

    // CITIZEN DETAILS
    reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        index: true
    },

    // ROAD ISSUE DETAILS
    category: {
        type: String,
        required: true
    },

    location: {
        type: String,
        required: true
    },

    // MAP COORDINATES
    latitude: {
        type: Number,
        required: true
    },

    longitude: {
        type: Number,
        required: true
    },

    description: {
        type: String,
        required: true
    },

    imagePath: {
        type: String,
        required: true
    },

    // COMPLAINT STATUS
    status: {
        type: String,
        enum: ["Pending", "In Progress", "Resolved"],
        default: "Pending"
    },

    // ADMIN NOTES
    adminNote: {
        type: String,
        default: ""
    },

    // STAFF ASSIGNMENT
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    assignedAt: {
        type: Date,
        default: null
    },

    assignmentNote: {
        type: String,
        default: ""
    },

    // STATUS HISTORY
    statusHistory: [
        {
            status: {
                type: String,
                enum: ["Pending", "In Progress", "Resolved"],
                required: true
            },

            note: {
                type: String,
                default: ""
            },

            updatedAt: {
                type: Date,
                default: Date.now
            }
        }
    ]

}, {
    timestamps: true
});

module.exports = mongoose.model("RoadReport", roadReportSchema);
