#!/usr/bin/env python3
import os


def add(left, right):
    total = left + right
    note = "# inside a string is text"
    block = '''
# inside a multi-line string is text
'''
    return total, note, block, os.sep
