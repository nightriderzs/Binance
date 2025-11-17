import { Sequelize, DataTypes } from 'sequelize';

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './trading.db',
  logging: false
});

// Portfolio model
export const Portfolio = sequelize.define('Portfolio', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  totalCapital: {
    type: DataTypes.FLOAT,
    defaultValue: 10000
  },
  availableCapital: {
    type: DataTypes.FLOAT,
    defaultValue: 10000
  }
});

// Asset model
export const Asset = sequelize.define('Asset', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  symbol: {
    type: DataTypes.STRING,
    allowNull: false
  },
  quantity: {
    type: DataTypes.FLOAT,
    defaultValue: 0
  },
  averagePrice: {
    type: DataTypes.FLOAT,
    defaultValue: 0
  },
  investedAmount: {
    type: DataTypes.FLOAT,
    defaultValue: 0
  }
});

// Trade history model
export const Trade = sequelize.define('Trade', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  symbol: {
    type: DataTypes.STRING,
    allowNull: false
  },
  side: {
    type: DataTypes.STRING,
    allowNull: false
  },
  quantity: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  price: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  leverage: {
    type: DataTypes.INTEGER,
    defaultValue: 1
  },
  fee: {
    type: DataTypes.FLOAT,
    defaultValue: 0
  },
  totalCost: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  pnl: {
    type: DataTypes.FLOAT,
    defaultValue: 0
  }
}, {
  timestamps: true
});

// Define relationships
Portfolio.hasMany(Asset, { foreignKey: 'portfolioId' });
Portfolio.hasMany(Trade, { foreignKey: 'portfolioId' });
Asset.belongsTo(Portfolio, { foreignKey: 'portfolioId' });
Trade.belongsTo(Portfolio, { foreignKey: 'portfolioId' });

// Initialize database
export async function initializeDatabase() {
  try {
    await sequelize.authenticate();
    console.log('Database connection established.');
    
    await sequelize.sync({ force: false });
    console.log('Database synchronized.');
    
    // Create default portfolio if it doesn't exist
    const portfolioCount = await Portfolio.count();
    if (portfolioCount === 0) {
      await Portfolio.create({});
      console.log('Default portfolio created.');
    }
  } catch (error) {
    console.error('Database initialization failed:', error);
  }
}

export default sequelize;
