#!/bin/bash

# --- Default values ---
ADDONS="./addons"
RUN_COUNT=3
USE_NEW_WINDOW=false

usage() {
    echo "Usage: $0 -d <base_dbname> -t <test_tag> [-a <addons_path>] [-n <number_of_runs>] [-w]"
    echo "  -d    Base DB name (required)"
    echo "  -t    Test tag (required)"
    echo "  -a    Addons path (default: ./addons)"
    echo "  -n    Number of parallel test runs (default: 3)"
    echo "  -w    Open each test in a new window instead of a new tab"
    exit 1
}

while getopts ":d:a:n:t:w" opt; do
  case ${opt} in
    d ) BASE_DB=$OPTARG ;;
    a ) ADDONS=$OPTARG ;;
    n ) RUN_COUNT=$OPTARG ;;
    t ) TEST_TAG=$OPTARG ;;
    w ) USE_NEW_WINDOW=true ;;
    \? ) usage ;;
  esac
done

if [[ -z "$BASE_DB" || -z "$TEST_TAG" ]]; then
    echo "❌ Error: Base DB (-d) and Test Tag (-t) are required."
    usage
fi

BASE_PORT=8060
FILESTORE_DIR="$HOME/.local/share/Odoo/filestore"

for cmd in gnome-terminal createdb dropdb cp rm; do
    if ! command -v $cmd &> /dev/null; then
        echo "❌ '$cmd' is required but not installed."
        exit 1
    fi
done

for i in $(seq 1 $RUN_COUNT); do
    PORT=$((BASE_PORT + i - 1))
    CLONE_DB="${BASE_DB}_${i}"
    CLONE_FILESTORE="${FILESTORE_DIR}/${CLONE_DB}"
    WINDOW_TITLE="Test ${i} (${CLONE_DB})"

    CMD="
        echo '🔁 Creating DB $CLONE_DB from $BASE_DB...';
        createdb $CLONE_DB --template=$BASE_DB;

        echo '📂 Copying filestore for $CLONE_DB...';
        if [ -d \"$FILESTORE_DIR/$BASE_DB\" ]; then
            cp -r \"$FILESTORE_DIR/$BASE_DB\" \"$CLONE_FILESTORE\"
        else
            echo '⚠️  Warning: Filestore for $BASE_DB not found!'
        fi

        echo '🚀 Running test on $CLONE_DB (port $PORT)...';
        ./odoo-bin --addons-path=$ADDONS -d $CLONE_DB --test-enable --test-tags $TEST_TAG -p $PORT;

        echo '🧹 Dropping DB $CLONE_DB...';
        dropdb $CLONE_DB;

        echo '🧹 Removing filestore $CLONE_FILESTORE...';
        rm -rf \"$CLONE_FILESTORE\"

        echo '✅ Test complete for $CLONE_DB. Press any key to close...';
        read -n 1;
    "

    if $USE_NEW_WINDOW; then
        gnome-terminal --title="$WINDOW_TITLE" --window -- bash -c "$CMD" &
    else
        gnome-terminal --title="$WINDOW_TITLE" --tab -- bash -c "$CMD" &
    fi
done

wait
