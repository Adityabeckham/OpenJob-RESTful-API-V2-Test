/**
 * Migration: Add owner_id column to jobs table
 * This allows tracking which user (job poster) created the job,
 * enabling email notifications when a candidate applies.
 */
exports.up = (pgm) => {
  pgm.addColumn('jobs', {
    owner_id: {
      type: 'VARCHAR(50)',
      references: '"users"',
      onDelete: 'SET NULL',
      notNull: false,
    },
  });
};

exports.down = (pgm) => {
  pgm.dropColumn('jobs', 'owner_id');
};
