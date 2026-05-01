// Minimal rules for DVWA/webshell/RCE narrative (VadYaraScan on memdump)
rule net_user {
    strings: $a = "net user" wide ascii
    condition: $a
}
rule rdp_add {
    strings: $a = "Remote Desktop Users" wide ascii
    condition: $a
}
rule c99 {
    strings: $a = "c99" nocase ascii wide
    condition: $a
}
rule phpshell_str {
    strings: $a = "phpshell" nocase ascii wide
    condition: $a
}
