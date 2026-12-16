// ==========================================
// IMPORT REQUIRED PACKAGES
// ==========================================

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const RoadReport = require("./models/RoadReport");

require("dotenv").config();


// ==========================================
// MONGODB CONNECTION - SHARED CONNECTION
// ==========================================

const mongoClientPromise = mongoose.connect(process.env.MONGO_URI)
    .then(() => {

        console.log("MongoDB Connected Successfully");

        return mongoose.connection.getClient();

    })
    .catch((error) => {

        console.error("MongoDB Connection Error:", error);

        throw error;

    });


const app = express();


// ==========================================
// CREATE UPLOADS FOLDER
// ==========================================

const uploadFolder = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}


// ==========================================
// MULTER CONFIGURATION
// ==========================================

const storage = multer.diskStorage({

    destination: function (req, file, cb) {
        cb(null, uploadFolder);
    },

    filename: function (req, file, cb) {

        const uniqueName =
            Date.now() + "-" +
            file.originalname.replace(/[^a-zA-Z0-9.]/g, "_");

        cb(null, uniqueName);
    }

});


const upload = multer({

    storage: storage,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: function (req, file, cb) {

        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed!"));
        }

    }

});


// ==========================================
// MIDDLEWARE CONFIGURATION
// ==========================================

app.use(cors({

    origin: [
        "http://localhost:5173",
        "http://localhost:5174"
    ],

    credentials: true

}));

app.use(express.json());


// ==========================================
// SERVE UPLOADED IMAGES
// ==========================================

app.use("/uploads", express.static(uploadFolder));


// ==========================================
// SESSION CONFIGURATION
// ==========================================

app.use(session({

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    store: MongoStore.create({

        clientPromise: mongoClientPromise,

        collectionName: "sessions"

    }),

    cookie: {

        maxAge: 24 * 60 * 60 * 1000,

        httpOnly: true,

        secure: false,

        sameSite: "lax"

    }

}));


// ==========================================
// REQUEST LOGGER
// ==========================================

app.use((req, res, next) => {

    console.log("REQUEST RECEIVED:");

    console.log(req.method, req.url);

    next();

});


// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

const requireAuth = (req, res, next) => {

    if (!req.session || !req.session.user) {

        return res.status(401).json({

            message: "Please login first"

        });

    }

    next();

};


// ==========================================
// ADMIN AUTHORIZATION MIDDLEWARE
// ==========================================

const requireAdmin = (req, res, next) => {

    if (!req.session || !req.session.user) {

        return res.status(401).json({

            message: "Please login first"

        });

    }

    const role = String(req.session.user.role || "")
        .trim()
        .toLowerCase();

    console.log("ADMIN AUTH CHECK");

    console.log("User:", req.session.user.email);

    console.log("Role:", role);

    if (role !== "admin") {

        return res.status(403).json({

            message: "Access denied. Admin privileges required."

        });

    }

    next();

};


// ==========================================
// STAFF AUTHORIZATION MIDDLEWARE
// ==========================================

const requireStaff = (req, res, next) => {

    if (!req.session || !req.session.user) {

        return res.status(401).json({

            message: "Please login first"

        });

    }

    const role = String(req.session.user.role || "")
        .trim()
        .toLowerCase();

    if (role !== "staff") {

        return res.status(403).json({

            message: "Access denied. Staff privileges required."

        });

    }

    next();

};


// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {

    res.send("Welcome to SmartRoad API!");

});


// ==========================================
// TEST ROUTE
// ==========================================

app.get("/test", (req, res) => {

    res.status(200).json({

        message: "SmartRoad Backend is working!"

    });

});


// ==========================================
// USER REGISTRATION
// ==========================================

app.post("/api/auth/register", async (req, res) => {

    try {

        const { name, email, password } = req.body;

        const cleanName = String(name || "").trim();

        const cleanEmail = String(email || "")
            .trim()
            .toLowerCase();

        const cleanPassword = String(password || "");

        if (!cleanName || !cleanEmail || !cleanPassword) {

            return res.status(400).json({

                message: "Please fill all required fields"

            });

        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(cleanEmail)) {

            return res.status(400).json({

                message: "Please enter a valid email address"

            });

        }

        if (cleanPassword.length < 6) {

            return res.status(400).json({

                message: "Password must contain at least 6 characters"

            });

        }

        const existingUser = await User.findOne({

            email: cleanEmail

        });

        if (existingUser) {

            return res.status(409).json({

                message: "Email already registered"

            });

        }

        const hashedPassword = await bcrypt.hash(cleanPassword, 10);

        const newUser = new User({

            name: cleanName,

            email: cleanEmail,

            password: hashedPassword

        });

        await newUser.save();

        res.status(201).json({

            message: "Registration successful!",

            user: {

                id: newUser._id,

                name: newUser.name,

                email: newUser.email,

                role: newUser.role

            }

        });

    } catch (error) {

        console.log("Registration Error:", error);

        res.status(500).json({

            message: "Registration failed",

            error: error.message

        });

    }

});


// ==========================================
// USER LOGIN
// ==========================================

app.post("/api/auth/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        const cleanEmail = String(email || "")
            .trim()
            .toLowerCase();

        const cleanPassword = String(password || "");

        if (!cleanEmail || !cleanPassword) {

            return res.status(400).json({

                message: "Email and password are required"

            });

        }

        const user = await User.findOne({

            email: cleanEmail

        });

        if (!user) {

            return res.status(401).json({

                message: "Invalid email or password"

            });

        }

        const isPasswordCorrect = await bcrypt.compare(
            cleanPassword,
            user.password
        );

        if (!isPasswordCorrect) {

            return res.status(401).json({

                message: "Invalid email or password"

            });

        }

        req.session.user = {

            id: user._id,

            name: user.name,

            email: user.email,

            role: user.role

        };

        req.session.save((error) => {

            if (error) {

                console.log("Session Save Error:", error);

                return res.status(500).json({

                    message: "Login session could not be saved"

                });

            }

            res.status(200).json({

                message: "Login successful!",

                user: req.session.user

            });

        });

    } catch (error) {

        console.log("Login Error:", error);

        res.status(500).json({

            message: "Login failed",

            error: error.message

        });

    }

});


// ==========================================
// CHECK CURRENT LOGIN SESSION
// ==========================================

app.get("/api/auth/me", (req, res) => {

    if (!req.session || !req.session.user) {

        return res.status(401).json({

            message: "Not logged in"

        });

    }

    res.status(200).json({

        user: req.session.user

    });

});


// ==========================================
// USER LOGOUT
// ==========================================

app.post("/api/auth/logout", (req, res) => {

    req.session.destroy((error) => {

        if (error) {

            console.log("Logout Error:", error);

            return res.status(500).json({

                message: "Logout failed"

            });

        }

        res.clearCookie("connect.sid");

        res.status(200).json({

            message: "Logout successful!"

        });

    });

});


// ==========================================
// CREATE STAFF ACCOUNT - ADMIN ONLY
// ==========================================

app.post("/api/admin/staff", requireAdmin, async (req, res) => {

    try {

        const { name, email, password } = req.body;

        const cleanName = String(name || "").trim();

        const cleanEmail = String(email || "")
            .trim()
            .toLowerCase();

        const cleanPassword = String(password || "");

        if (!cleanName || !cleanEmail || !cleanPassword) {

            return res.status(400).json({

                message: "Please provide name, email and password"

            });

        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(cleanEmail)) {

            return res.status(400).json({

                message: "Please enter a valid email address"

            });

        }

        if (cleanPassword.length < 6) {

            return res.status(400).json({

                message: "Password must contain at least 6 characters"

            });

        }

        const existingUser = await User.findOne({

            email: cleanEmail

        });

        if (existingUser) {

            return res.status(409).json({

                message: "Email already registered"

            });

        }

        const hashedPassword = await bcrypt.hash(cleanPassword, 10);

        const newStaff = new User({

            name: cleanName,

            email: cleanEmail,

            password: hashedPassword,

            role: "staff"

        });

        await newStaff.save();

        res.status(201).json({

            message: "Staff account created successfully!",

            staff: {

                id: newStaff._id,

                name: newStaff.name,

                email: newStaff.email,

                role: newStaff.role

            }

        });

    } catch (error) {

        console.log("Create Staff Error:", error);

        res.status(500).json({

            message: "Failed to create staff account",

            error: error.message

        });

    }

});


// ==========================================
// GET ALL STAFF MEMBERS - ADMIN ONLY
// ==========================================

app.get("/api/admin/staff", requireAdmin, async (req, res) => {

    try {

        const staff = await User.find({

            role: "staff"

        }).select("name email");

        res.status(200).json({

            message: "Staff fetched successfully!",

            totalStaff: staff.length,

            staff: staff

        });

    } catch (error) {

        console.log("Fetch Staff Error:", error);

        res.status(500).json({

            message: "Failed to fetch staff",

            error: error.message

        });

    }

});


// ==========================================
// SUBMIT ROAD REPORT - CITIZEN
// ==========================================

app.post(
    "/api/reports",
    requireAuth,
    upload.single("image"),
    async (req, res) => {

        try {

            const {
                category,
                location,
                description,
                latitude,
                longitude
            } = req.body;

            if (
                !category ||
                !location ||
                !description ||
                !req.file ||
                latitude === undefined ||
                longitude === undefined
            ) {

                if (req.file) {

                    fs.unlinkSync(req.file.path);

                }

                return res.status(400).json({

                    message: "Please provide all required report details"

                });

            }

            const parsedLatitude = Number(latitude);

            const parsedLongitude = Number(longitude);

            if (
                !Number.isFinite(parsedLatitude) ||
                !Number.isFinite(parsedLongitude) ||
                parsedLatitude < -90 ||
                parsedLatitude > 90 ||
                parsedLongitude < -180 ||
                parsedLongitude > 180
            ) {

                if (req.file) {

                    fs.unlinkSync(req.file.path);

                }

                return res.status(400).json({

                    message: "Invalid latitude or longitude"

                });

            }

            const newReport = new RoadReport({

                reportedBy: req.session.user.id,

                category: category,

                location: location,

                latitude: parsedLatitude,

                longitude: parsedLongitude,

                description: description,

                imagePath: `/uploads/${req.file.filename}`,

                status: "Pending",

                statusHistory: [

                    {

                        status: "Pending",

                        note: "Complaint submitted"

                    }

                ]

            });

            await newReport.save();

            res.status(201).json({

                message: "Road report submitted successfully!",

                report: newReport

            });

        } catch (error) {

            console.log("Report Submission Error:", error);

            res.status(500).json({

                message: "Failed to submit report",

                error: error.message

            });

        }

    }
);


// ==========================================
// GET CITIZEN'S OWN REPORTS
// ==========================================

app.get("/api/reports", requireAuth, async (req, res) => {

    try {

        const reports = await RoadReport.find({

            reportedBy: req.session.user.id

        })

            .populate("assignedTo", "name email")

            .sort({

                createdAt: -1

            });

        res.status(200).json({

            total: reports.length,

            reports: reports

        });

    } catch (error) {

        console.log("Fetch Citizen Reports Error:", error);

        res.status(500).json({

            message: "Failed to fetch reports",

            error: error.message

        });

    }

});


// ==========================================
// GET ALL REPORTS - ADMIN
// ==========================================

app.get("/api/admin/reports", requireAdmin, async (req, res) => {

    try {

        const reports = await RoadReport.find()

            .populate("reportedBy", "name email")

            .populate("assignedTo", "name email")

            .sort({

                createdAt: -1

            });

        res.status(200).json({

            total: reports.length,

            reports: reports

        });

    } catch (error) {

        console.log("Admin Fetch Reports Error:", error);

        res.status(500).json({

            message: "Failed to fetch reports",

            error: error.message

        });

    }

});


// ==========================================
// ASSIGN REPORT TO STAFF - ADMIN
// ==========================================

app.put(
    "/api/admin/reports/:id/assign",
    requireAdmin,
    async (req, res) => {

        try {

            const reportId = req.params.id;

            const { staffId, assignmentNote } = req.body;

            if (!mongoose.isValidObjectId(reportId)) {

                return res.status(400).json({

                    message: "Invalid report ID"

                });

            }

            if (!staffId || !mongoose.isValidObjectId(staffId)) {

                return res.status(400).json({

                    message: "Valid staff ID is required"

                });

            }

            const staff = await User.findOne({

                _id: staffId,

                role: "staff"

            }).select("name email");

            if (!staff) {

                return res.status(404).json({

                    message: "Staff member not found"

                });

            }

            const report = await RoadReport.findById(reportId);

            if (!report) {

                return res.status(404).json({

                    message: "Road report not found"

                });

            }

            report.assignedTo = staff._id;

            report.assignedAt = new Date();

            report.assignmentNote = String(assignmentNote || "").trim();

            await report.save();

            const updatedReport = await RoadReport.findById(reportId)

                .populate("reportedBy", "name email")

                .populate("assignedTo", "name email");

            res.status(200).json({

                message: "Report assigned to staff successfully!",

                report: updatedReport

            });

        } catch (error) {

            console.log("Assign Staff Error:", error);

            res.status(500).json({

                message: "Failed to assign report",

                error: error.message

            });

        }

    }
);


// ==========================================
// UPDATE REPORT STATUS - ADMIN
// ==========================================

app.put(
    "/api/admin/reports/:id/status",
    requireAdmin,
    async (req, res) => {

        try {

            const reportId = req.params.id;

            const { status, adminNote } = req.body;

            const allowedStatuses = [

                "Pending",

                "In Progress",

                "Resolved"

            ];

            if (!mongoose.isValidObjectId(reportId)) {

                return res.status(400).json({

                    message: "Invalid report ID"

                });

            }

            if (!allowedStatuses.includes(status)) {

                return res.status(400).json({

                    message: "Invalid status value"

                });

            }

            const report = await RoadReport.findById(reportId);

            if (!report) {

                return res.status(404).json({

                    message: "Report not found"

                });

            }

            const cleanNote = String(adminNote || "").trim();

            const statusChanged = report.status !== status;

            const noteChanged = report.adminNote !== cleanNote;

            report.status = status;

            report.adminNote = cleanNote;

            if (statusChanged || noteChanged) {

                report.statusHistory.push({

                    status: status,

                    note: cleanNote || `Status updated to ${status}`,

                    updatedAt: new Date()

                });

            }

            await report.save();

            const updatedReport = await RoadReport.findById(reportId)

                .populate("reportedBy", "name email")

                .populate("assignedTo", "name email");

            res.status(200).json({

                message: "Report status updated successfully!",

                report: updatedReport

            });

        } catch (error) {

            console.log("Admin Status Update Error:", error);

            res.status(500).json({

                message: "Failed to update report status",

                error: error.message

            });

        }

    }
);


// ==========================================
// GET ASSIGNED REPORTS - STAFF
// ==========================================

app.get("/api/staff/reports", requireStaff, async (req, res) => {

    try {

        const reports = await RoadReport.find({

            assignedTo: req.session.user.id

        })

            .populate("reportedBy", "name email")

            .populate("assignedTo", "name email")

            .sort({

                assignedAt: -1

            });

        res.status(200).json({

            message: "Assigned reports fetched successfully!",

            total: reports.length,

            reports: reports

        });

    } catch (error) {

        console.log("Staff Fetch Reports Error:", error);

        res.status(500).json({

            message: "Failed to fetch assigned reports",

            error: error.message

        });

    }

});


// ==========================================
// UPDATE ASSIGNED REPORT STATUS - STAFF
// ==========================================

app.put(
    "/api/staff/reports/:id/status",
    requireStaff,
    async (req, res) => {

        try {

            const reportId = req.params.id;

            const { status, note } = req.body;

            const allowedStatuses = [

                "In Progress",

                "Resolved"

            ];

            if (!mongoose.isValidObjectId(reportId)) {

                return res.status(400).json({

                    message: "Invalid report ID"

                });

            }

            if (!allowedStatuses.includes(status)) {

                return res.status(400).json({

                    message: "Invalid status value"

                });

            }

            const report = await RoadReport.findOne({

                _id: reportId,

                assignedTo: req.session.user.id

            });

            if (!report) {

                return res.status(404).json({

                    message: "Assigned report not found"

                });

            }

            report.status = status;

            report.statusHistory.push({

                status: status,

                note: String(note || "").trim() ||
                    `Status updated by staff: ${req.session.user.name}`,

                updatedAt: new Date()

            });

            await report.save();

            const updatedReport = await RoadReport.findById(reportId)

                .populate("reportedBy", "name email")

                .populate("assignedTo", "name email");

            res.status(200).json({

                message: "Report status updated successfully!",

                report: updatedReport

            });

        } catch (error) {

            console.log("Staff Status Update Error:", error);

            res.status(500).json({

                message: "Failed to update report status",

                error: error.message

            });

        }

    }
);


// ==========================================
// DELETE ROAD REPORT - ADMIN
// ==========================================

app.delete(
    "/api/admin/reports/:id",
    requireAdmin,
    async (req, res) => {

        try {

            const reportId = req.params.id;

            if (!mongoose.isValidObjectId(reportId)) {

                return res.status(400).json({

                    message: "Invalid report ID"

                });

            }

            const report = await RoadReport.findById(reportId);

            if (!report) {

                return res.status(404).json({

                    message: "Report not found"

                });

            }

            if (
                report.imagePath &&
                report.imagePath.startsWith("/uploads/")
            ) {

                const imageName = path.basename(report.imagePath);

                const imagePath = path.join(uploadFolder, imageName);

                if (fs.existsSync(imagePath)) {

                    fs.unlinkSync(imagePath);

                }

            }

            await RoadReport.findByIdAndDelete(reportId);

            res.status(200).json({

                message: "Report deleted successfully!",

                deletedId: reportId

            });

        } catch (error) {

            console.log("Delete Report Error:", error);

            res.status(500).json({

                message: "Failed to delete report",

                error: error.message

            });

        }

    }
);


// ==========================================
// MULTER ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {

    if (error instanceof multer.MulterError) {

        return res.status(400).json({

            message: error.message

        });

    }

    if (error.message === "Only image files are allowed!") {

        return res.status(400).json({

            message: error.message

        });

    }

    console.log("Server Error:", error);

    res.status(500).json({

        message: "Internal Server Error",

        error: error.message

    });

});


// ==========================================
// START SERVER AFTER MONGODB CONNECTION
// ==========================================

const PORT = process.env.PORT || 5001;

mongoClientPromise

    .then(() => {

        app.listen(PORT, () => {

            console.log(`SmartRoad server running on port ${PORT}`);

        });

    })

    .catch((error) => {

        console.error("Server startup failed:", error);

        process.exit(1);

    });