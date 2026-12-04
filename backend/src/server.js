require("dotenv").config();
const express = require("express");
const path = require("path");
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
//home route
app.get("/", (req, res) => {
    res.render("customer/home/index");
});

app.listen(PORT, () => {
  console.log(`Elan server started successfully...${PORT}`);
});
