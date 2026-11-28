#!/usr/bin/env python3
"""module docstring"""
import os


def add(left, right):
    """function docstring"""
    total = left + right  # trailing comment
    note = "# inside a string is text"
    block = '''
# inside a multi-line string is text
'''
    return total, note, block


class Box:
    """class docstring"""
    size = 1

    def grow(self):
        # full line comment
        return self.size + 1
