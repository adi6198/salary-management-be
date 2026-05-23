const jobTitleService = require('../services/jobTitle.service');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * Get all job titles with optional filtering.
 */
const getJobTitles = async (req, res, next) => {
  try {
    const jobTitles = await jobTitleService.getJobTitles(req.query);
    return sendSuccess(res, jobTitles, null, 200);
  } catch (error) {
    console.error('Error in fetching job titles', error);
    next(error);
  }
};

module.exports = {
  getJobTitles
};
