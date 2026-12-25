#!/usr/bin/env node
if(!['--help','-h','-v','--version'].includes(process.argv[2]))process.argv.splice(2,0,'build')
require('./kuolang.cjs')
