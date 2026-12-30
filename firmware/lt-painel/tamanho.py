"""Mede quanto o painel.c ocupa (codigo e ram), sem tocar em imagem nenhuma.  uso: python tamanho.py [opcoes extras do clang]"""
import os, sys, subprocess, tempfile
from pathlib import Path
AQ = Path(__file__).resolve().parent
import ziglang; from elftools.elf.elffile import ELFFile
zig = str(Path(ziglang.__file__).parent / ('zig.exe' if os.name == 'nt' else 'zig'))
ld = 'USB0 = 0x10001; SECTIONS { . = 0x80178100; .text : { *(.text*) *(.rodata*) } .data : { *(.data*) } . = 0x80200000; .bss : { *(.bss*) *(COMMON) } /DISCARD/ : { *(.ARM.*) *(.comment*) } }'
op = sys.argv[1:] if len(sys.argv) > 1 else ['-mlong-calls']
t = Path(tempfile.mkdtemp()); (t / 'l.ld').write_text(ld)
subprocess.run([zig, 'clang', '-Wall', '-Werror', '-Wno-unused-command-line-argument', '-target', 'thumbv7em-none-eabi', '-mcpu=cortex-m7', '-mfloat-abi=soft', '-Os', '-ffreestanding', '-fno-builtin', *op, '-c', AQ / 'painel.c', '-o', t / 'p.o'], check=True)
subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'pn_led', '-T', t / 'l.ld', t / 'p.o', '-o', t / 'p.elf'], check=True)
with open(t / 'p.elf', 'rb') as f:
    e = ELFFile(f)
    for n in ('.text', '.data', '.bss'):
        s = e.get_section_by_name(n); print(n, s and s['sh_size'])
    print('cabe no codigo:', 0x8017B800 - 0x80178100, 'ram:', 0x8017C800 - 0x8017B800)
    syms = sorted(((s['st_size'], s.name, s['st_value']) for s in e.get_section_by_name('.symtab').iter_symbols() if s['st_size']), reverse=True)
    for z, n, v in syms[:12]: print(z, n, hex(v))
