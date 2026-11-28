#!/bin/sh
echo "a # b"
cat <<EOF
# heredoc text is not a comment
EOF
value=${HOME#/}
