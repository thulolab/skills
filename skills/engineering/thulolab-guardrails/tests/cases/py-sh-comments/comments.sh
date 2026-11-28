#!/bin/sh
echo "a # b" # trailing comment
cat <<EOF
# heredoc text is not a comment
EOF
value=${HOME#/}
# full line comment
