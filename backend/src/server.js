require("dotenv").config();
const express = require("express");
const path = require("path");
const  connectDB = require("./config/database");
const authRoutes = require("./routes/customer/authRoutes");
const notificationRoutes = require("./routes/customer/notificationRoutes");
const profileRoutes = require("./routes/customer/profileRoutes");
const supportRoutes = require("./routes/customer/supportRoutes");
const customerPageRoutes = require("./routes/customer/customerPageRoutes");
const adminAuthRoutes = require("./routes/admin/adminAuthRoutes");
const adminDashboardRoutes = require("./routes/admin/adminDashboardRoutes");
const adminCustomerRoutes = require("./routes/admin/adminCustomerRoutes");
const adminProfileRoutes = require("./routes/admin/adminProfileRoutes");
const adminInboxRoutes = require("./routes/admin/adminInboxRoutes");
const cookieParser = require('cookie-parser');
const app = express();
// Google Sign-In configuration
app.locals.googleClientId = process.env.GOOGLE_CLIENT_ID;
//template engine setup
app.set("view engine", "ejs");
//saying server that where is views folder situated 
app.set("views", path.join(__dirname, "views"));
//port fetching from env
const PORT = process.env.PORT;
//static folder setting 
app.use(express.static(path.join(__dirname,"../../public")));
//Request body parsing middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/profile", profileRoutes);
app.use("/api/v1/support", supportRoutes);
app.use("/", customerPageRoutes);
app.use("/admin/auth", adminAuthRoutes);
app.use("/admin/dashboard", adminDashboardRoutes);
app.use("/admin/customers", adminCustomerRoutes);
app.use("/admin/profile", adminProfileRoutes);
app.use("/admin/inbox", adminInboxRoutes);
//home route
app.get("/", (req, res) => {
    res.render("customer/home/index");
});

//start server after database connection
const startServer = async()=>{
  await connectDB();

app.listen(PORT, () => {
  console.log(`Elan server started successfully...${PORT}`);
});
};
startServer();