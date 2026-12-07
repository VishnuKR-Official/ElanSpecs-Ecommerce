require("dotenv").config();
const express = require("express");
const path = require("path");
const  connectDB = require("./01-config/database");
const authRoutes = require("./02-routes/customer/authRoutes");
const notificationRoutes = require("./02-routes/customer/notificationRoutes");
const app = express();
//template engine setup
app.set("view engine", "ejs");
//saying server that where is views folder situated 
app.set("views", path.join(__dirname, "08-views"));
//port fetching from env
const PORT = process.env.PORT;
//static folder setting 
app.use(express.static(path.join(__dirname,"../../public")));
//Request body parsing middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/notifications", notificationRoutes);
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