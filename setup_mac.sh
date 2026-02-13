#!/bin/bash
echo "Installing project dependencies..."

# Check Homebrew
if ! command -v brew &> /dev/null; then
    echo "Homebrew could not be found. Please install Homebrew first."
    exit 1
fi

# Install Redis
if ! command -v redis-server &> /dev/null; then
    echo "Installing Redis..."
    brew install redis
    brew services start redis
else
    echo "Redis is already installed."
fi

# Install Mosquitto
if ! command -v mosquitto &> /dev/null; then
    echo "Installing Mosquitto..."
    brew install mosquitto
    brew services start mosquitto
else
    echo "Mosquitto is already installed."
fi

# Install PostgreSQL (if needed, client is present)
if ! command -v postgres &> /dev/null; then
    echo "Installing PostgreSQL..."
    brew install postgresql
    brew services start postgresql
    # Create DB and User
    createdb crop_supply_chain
    createuser -s user with password 'password'
else
    echo "Postgres is already installed."
fi

echo "All services installed/checked."
