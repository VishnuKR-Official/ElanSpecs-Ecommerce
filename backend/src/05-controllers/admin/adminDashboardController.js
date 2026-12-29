const adminDashboardController = (req, res) => {

    return res.render('admin/dashboard/index', {
        admin: req.admin
    });

};

module.exports = adminDashboardController;