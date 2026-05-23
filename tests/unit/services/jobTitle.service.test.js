const jobTitleService = require('../../../src/services/jobTitle.service');
const { JobTitle } = require('../../mocks/sequelizeMock');

jest.mock('../../../src/models', () => ({
  JobTitle: require('../../mocks/sequelizeMock').JobTitle
}));

describe('JobTitle Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getJobTitles', () => {
    it('should retrieve list of job titles ordered by name ASC', async () => {
      const mockRows = [
        { id: 'job-1', name: 'Software Engineer', is_active: true },
        { id: 'job-2', name: 'Product Manager', is_active: true }
      ];

      jest.spyOn(JobTitle, 'findAll').mockResolvedValue(mockRows);

      const result = await jobTitleService.getJobTitles({});

      expect(result).toEqual(mockRows);
      expect(JobTitle.findAll).toHaveBeenCalledWith({
        where: { is_active: true },
        order: [['name', 'ASC']]
      });
    });

    it('should filter by is_active false', async () => {
      jest.spyOn(JobTitle, 'findAll').mockResolvedValue([]);

      await jobTitleService.getJobTitles({ is_active: 'false' });

      expect(JobTitle.findAll).toHaveBeenCalledWith({
        where: { is_active: false },
        order: [['name', 'ASC']]
      });
    });

    it('should filter by is_active true', async () => {
      jest.spyOn(JobTitle, 'findAll').mockResolvedValue([]);

      await jobTitleService.getJobTitles({ is_active: 'true' });

      expect(JobTitle.findAll).toHaveBeenCalledWith({
        where: { is_active: true },
        order: [['name', 'ASC']]
      });
    });

    it('should not filter by is_active if all is passed', async () => {
      jest.spyOn(JobTitle, 'findAll').mockResolvedValue([]);

      await jobTitleService.getJobTitles({ is_active: 'all' });

      expect(JobTitle.findAll).toHaveBeenCalledWith({
        where: {},
        order: [['name', 'ASC']]
      });
    });
  });
});
