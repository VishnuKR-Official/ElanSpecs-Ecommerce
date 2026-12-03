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
    const products = [
        { 
        name: "aviator",
        price : 4677,
        instock: true
        },

        {
        name: "round specs",
        price : 5677,
        instock: true
        },

        {
        name: "blue ray",
        price : 3677,
        instock: false
        }
       
        ];

  res.render("home", {
    products: products
  });
});

app.listen(PORT, () => {
  console.log(`Elan server started successfully...${PORT}`);
});
